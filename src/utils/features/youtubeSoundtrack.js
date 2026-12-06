const YOUTUBE_BASE_URL = "https://www.googleapis.com/youtube/v3";

const API_KEYS = (import.meta.env.VITE_YOUTUBE_API_KEY || "")
  .split(",")
  .map((key) => key.trim())
  .filter((key) => key.length > 0);

let currentKeyIndex = 0;

const getCurrentApiKey = () => {
  if (API_KEYS.length === 0) return "";
  return API_KEYS[currentKeyIndex % API_KEYS.length];
};

const rotateToNextKey = () => {
  if (API_KEYS.length > 1) {
    currentKeyIndex++;
    console.log(
      `[YOUTUBE] Rotating to API key ${(currentKeyIndex % API_KEYS.length) + 1} of ${API_KEYS.length}`,
    );
    return true;
  }
  return false;
};

const searchYouTubeVideos = async (query, options = {}, retryCount = 0) => {
  const currentKey = getCurrentApiKey();

  if (!currentKey) {
    console.warn("[YOUTUBE] No API keys configured");
    return [];
  }

  try {
    const {
      maxResults = 10,
      order = "relevance",
      type = "video",
      videoDuration = "any",
    } = options;

    const params = new URLSearchParams({
      part: "snippet",
      q: query,
      maxResults: maxResults.toString(),
      order,
      type,
      videoDuration,
      key: currentKey,
    });

    const url = `${YOUTUBE_BASE_URL}/search?${params}`;
    console.log(`[YOUTUBE] Searching: "${query}"`);

    const response = await fetch(url);

    if (response.status === 403 || response.status === 429) {
      const errorText = await response.text();
      console.error(
        `[YOUTUBE] API quota exceeded (${response.status}):`,
        errorText,
      );

      if (retryCount < API_KEYS.length && rotateToNextKey()) {
        console.log("[YOUTUBE] Retrying with next API key...");
        return searchYouTubeVideos(query, options, retryCount + 1);
      }

      throw new Error("QUOTA_EXCEEDED");
    }

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[YOUTUBE] API error ${response.status}:`, errorText);
      throw new Error(`YouTube API error: ${response.status}`);
    }

    const data = await response.json();
    console.log(
      `[YOUTUBE] Found ${data.items?.length || 0} results for: "${query}"`,
    );

    return (
      data.items?.map((item) => ({
        id: item.id.videoId,
        title: item.snippet.title,
        description: item.snippet.description,
        thumbnail: item.snippet.thumbnails.medium.url,
        thumbnailHigh: item.snippet.thumbnails.high?.url,
        channelTitle: item.snippet.channelTitle,
        publishedAt: item.snippet.publishedAt,
        videoUrl: `https://www.youtube.com/watch?v=${item.id.videoId}`,
      })) || []
    );
  } catch (error) {
    if (error.message === "QUOTA_EXCEEDED") {
      throw error;
    }
    console.error("[YOUTUBE] Search error:", error);
    return [];
  }
};

const getVideoStatistics = async (videoId, retryCount = 0) => {
  const currentKey = getCurrentApiKey();
  if (!currentKey || !videoId) return null;

  try {
    const params = new URLSearchParams({
      part: "statistics,contentDetails",
      id: videoId,
      key: currentKey,
    });

    const response = await fetch(`${YOUTUBE_BASE_URL}/videos?${params}`);

    if (response.status === 403 || response.status === 429) {
      if (retryCount < API_KEYS.length && rotateToNextKey()) {
        return getVideoStatistics(videoId, retryCount + 1);
      }
      throw new Error("QUOTA_EXCEEDED");
    }

    if (!response.ok) throw new Error(`YouTube API error: ${response.status}`);

    const data = await response.json();
    const video = data.items?.[0];

    if (!video) return null;

    return {
      viewCount: parseInt(video.statistics.viewCount) || 0,
      likeCount: parseInt(video.statistics.likeCount) || 0,
      duration: video.contentDetails.duration,
    };
  } catch (error) {
    if (error.message === "QUOTA_EXCEEDED") {
      throw error;
    }
    console.error("Error fetching video statistics:", error);
    return null;
  }
};

export const searchMovieSoundtrack = async (
  movieTitle,
  year = "",
  composer = "",
) => {
  const queries = [
    `${movieTitle} ${year} soundtrack`.trim(),
    `${movieTitle} ${year} OST`.trim(),
    `${movieTitle} ${year} score music`.trim(),
    `${movieTitle} official soundtrack`.trim(),
    composer ? `${movieTitle} ${composer} music`.trim() : null,
  ].filter(Boolean);

  try {
    const allResults = await Promise.all(
      queries.map((query) =>
        searchYouTubeVideos(query, { maxResults: 8, order: "relevance" }),
      ),
    );

    const flatResults = allResults.flat();
    const uniqueResults = Array.from(
      new Map(flatResults.map((item) => [item.id, item])).values(),
    );

    const filteredResults = uniqueResults.filter((video) => {
      const title = video.title.toLowerCase();
      const movieLower = movieTitle.toLowerCase();

      const hasMovieTitle = title.includes(movieLower);
      const hasSoundtrackKeywords =
        title.includes("soundtrack") ||
        title.includes("ost") ||
        title.includes("score") ||
        title.includes("theme") ||
        title.includes("music");

      return hasMovieTitle || hasSoundtrackKeywords;
    });

    const resultsWithStats = await Promise.all(
      filteredResults.slice(0, 20).map(async (video) => {
        const stats = await getVideoStatistics(video.id);
        return { ...video, stats };
      }),
    );

    resultsWithStats.sort((a, b) => {
      const viewsA = a.stats?.viewCount || 0;
      const viewsB = b.stats?.viewCount || 0;
      return viewsB - viewsA;
    });

    return resultsWithStats.slice(0, 12);
  } catch (error) {
    console.error("Error searching movie soundtrack:", error);
    return [];
  }
};

export const searchSoundtrackTracks = async (movieTitle, year = "") => {
  const queries = [
    `${movieTitle} ${year} soundtrack`.trim(),
    `${movieTitle} ${year} theme song`.trim(),
    `${movieTitle} music`.trim(),
  ];

  try {
    const allResults = await Promise.all(
      queries.map((query) =>
        searchYouTubeVideos(query, {
          maxResults: 8,
          order: "relevance",
        }),
      ),
    );

    const flatResults = allResults.flat();
    const uniqueResults = Array.from(
      new Map(flatResults.map((item) => [item.id, item])).values(),
    );

    const resultsWithStats = await Promise.all(
      uniqueResults.slice(0, 20).map(async (video) => {
        const stats = await getVideoStatistics(video.id);
        return { ...video, stats };
      }),
    );

    return resultsWithStats.slice(0, 15);
  } catch (error) {
    console.error("Error searching soundtrack tracks:", error);
    return [];
  }
};

export const searchComposerWorks = async (composerName, movieTitle = "") => {
  if (!composerName) return [];

  const queries = [
    `"${composerName}" "${movieTitle}" score`.trim(),
    `"${composerName}" film scores`.trim(),
    `"${composerName}" best soundtracks`.trim(),
  ];

  try {
    const allResults = await Promise.all(
      queries.map((query) =>
        searchYouTubeVideos(query, { maxResults: 5, order: "relevance" }),
      ),
    );

    const flatResults = allResults.flat();
    const uniqueResults = Array.from(
      new Map(flatResults.map((item) => [item.id, item])).values(),
    );

    return uniqueResults.slice(0, 10);
  } catch (error) {
    console.error("Error searching composer works:", error);
    return [];
  }
};

export const isYouTubeConfigured = () => {
  return API_KEYS.length > 0;
};

export const parseDuration = (duration) => {
  if (!duration) return "N/A";

  const match = duration.match(/PT(\d+H)?(\d+M)?(\d+S)?/);
  if (!match) return "N/A";

  const hours = parseInt(match[1]) || 0;
  const minutes = parseInt(match[2]) || 0;
  const seconds = parseInt(match[3]) || 0;

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  }
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
};

export const formatViewCount = (count) => {
  if (!count) return "0 views";

  if (count >= 1000000) {
    return `${(count / 1000000).toFixed(1)}M views`;
  }
  if (count >= 1000) {
    return `${(count / 1000).toFixed(1)}K views`;
  }
  return `${count} views`;
};
