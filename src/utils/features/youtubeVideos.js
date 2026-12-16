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
      `[YOUTUBE_VIDEOS] Rotating to API key ${(currentKeyIndex % API_KEYS.length) + 1} of ${API_KEYS.length}`,
    );
    return true;
  }
  return false;
};

const searchYouTubeVideos = async (query, options = {}, retryCount = 0) => {
  const currentKey = getCurrentApiKey();

  if (!currentKey) {
    console.warn("[YOUTUBE_VIDEOS] No API keys configured");
    return [];
  }

  const {
    maxResults = 10,
    order = "relevance",
    videoDuration = "any",
    videoType = "any",
  } = options;

  const url = new URL("https://www.googleapis.com/youtube/v3/search");
  url.searchParams.append("part", "snippet");
  url.searchParams.append("q", query);
  url.searchParams.append("type", "video");
  url.searchParams.append("maxResults", maxResults.toString());
  url.searchParams.append("order", order);
  url.searchParams.append("videoDuration", videoDuration);
  url.searchParams.append("videoEmbeddable", "true");
  url.searchParams.append("key", currentKey);

  if (videoType !== "any") {
    url.searchParams.append("videoType", videoType);
  }

  try {
    console.log(`[YOUTUBE_VIDEOS] Searching: "${query}"`);
    const response = await fetch(url.toString());

    if (response.status === 403 || response.status === 429) {
      const errorText = await response.text();
      console.error(
        `[YOUTUBE_VIDEOS] API quota exceeded (${response.status}):`,
        errorText,
      );

      if (retryCount < API_KEYS.length && rotateToNextKey()) {
        console.log("[YOUTUBE_VIDEOS] Retrying with next API key...");
        return searchYouTubeVideos(query, options, retryCount + 1);
      }

      throw new Error("QUOTA_EXCEEDED");
    }

    if (!response.ok) {
      console.error(
        `[YOUTUBE_VIDEOS] Search failed (${response.status}):`,
        await response.text(),
      );
      return [];
    }

    const data = await response.json();

    if (!data.items || data.items.length === 0) {
      console.log(`[YOUTUBE_VIDEOS] No results found for: "${query}"`);
      return [];
    }

    const videoIds = data.items.map((item) => item.id.videoId).join(",");
    const statsData = await getVideoStatistics(videoIds, retryCount);

    const videosWithStats = data.items.map((item) => {
      const stats = statsData.find((s) => s.id === item.id.videoId);
      return {
        id: item.id.videoId,
        title: item.snippet.title,
        description: item.snippet.description,
        channelTitle: item.snippet.channelTitle,
        channelId: item.snippet.channelId,
        publishedAt: item.snippet.publishedAt,
        thumbnail:
          item.snippet.thumbnails.medium?.url ||
          item.snippet.thumbnails.default?.url,
        thumbnailHigh: item.snippet.thumbnails.high?.url,
        videoUrl: `https://www.youtube.com/watch?v=${item.id.videoId}`,
        stats: stats || null,
      };
    });

    console.log(`[YOUTUBE_VIDEOS] Found ${videosWithStats.length} videos`);
    return videosWithStats;
  } catch (error) {
    if (error.message === "QUOTA_EXCEEDED") {
      throw error;
    }
    console.error("[YOUTUBE_VIDEOS] Search error:", error);
    return [];
  }
};

const getVideoStatistics = async (videoIds, retryCount = 0) => {
  const currentKey = getCurrentApiKey();

  if (!currentKey || !videoIds) {
    return [];
  }

  const url = new URL("https://www.googleapis.com/youtube/v3/videos");
  url.searchParams.append("part", "statistics,contentDetails");
  url.searchParams.append("id", videoIds);
  url.searchParams.append("key", currentKey);

  try {
    const response = await fetch(url.toString());

    if (response.status === 403 || response.status === 429) {
      const errorText = await response.text();
      console.error(
        `[YOUTUBE_VIDEOS] API quota exceeded (${response.status}):`,
        errorText,
      );

      if (retryCount < API_KEYS.length && rotateToNextKey()) {
        console.log(
          "[YOUTUBE_VIDEOS] Retrying statistics with next API key...",
        );
        return getVideoStatistics(videoIds, retryCount + 1);
      }

      throw new Error("QUOTA_EXCEEDED");
    }

    if (!response.ok) {
      return [];
    }

    const data = await response.json();

    return data.items.map((item) => ({
      id: item.id,
      viewCount: item.statistics.viewCount,
      likeCount: item.statistics.likeCount,
      commentCount: item.statistics.commentCount,
      duration: item.contentDetails.duration,
    }));
  } catch (error) {
    if (error.message === "QUOTA_EXCEEDED") {
      throw error;
    }
    console.error("[YOUTUBE_VIDEOS] Statistics error:", error);
    return [];
  }
};

const escapeRegExp = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const filterRelevantVideos = (videos, title, year = "", mediaType = "movie") => {
  if (!Array.isArray(videos) || !title) return [];
  const cleanTitle = title.trim();
  const titleRegex = new RegExp(`\\b${escapeRegExp(cleanTitle)}\\b`, "i");
  const releaseYearNum = year ? parseInt(year, 10) : null;
  const noisePatterns = [
    /\ba\$ap\s*rocky\b/i,
    /\basap\s*rocky\b/i,
    /\bofficial\s+music\s+video\b/i,
    /\bofficial\s+audio\b/i,
    /\blyric\s+video\b/i,
    /\btype\s+beat\b/i,
    /\bfull\s+album\b/i,
  ];

  return videos.filter((v) => {
    const vTitle = v.title || "";
    const vDesc = v.description || "";
    const combined = `${vTitle} ${vDesc}`;

    if (!titleRegex.test(combined)) return false;

    if (noisePatterns.some((re) => re.test(combined))) return false;

    if (releaseYearNum && !isNaN(releaseYearNum) && v.publishedAt) {
      const pubYear = new Date(v.publishedAt).getFullYear();
      if (pubYear < releaseYearNum - 1) return false;
    }

    return true;
  });
};

export const searchOfficialTrailers = async (
  title,
  year = "",
  mediaType = "movie",
) => {
  const mediaHint = mediaType === "tv" ? "series" : "movie";
  const queries = [
    `"${title}" ${year} official trailer`,
    `"${title}" ${year} ${mediaHint} trailer`,
  ];

  for (const query of queries) {
    const results = filterRelevantVideos(
      await searchYouTubeVideos(query, {
        maxResults: 10,
        order: "relevance",
      }),
      title,
      year,
      mediaType,
    );

    if (results.length > 0) {
      return results;
    }
  }

  return [];
};

export const searchBehindTheScenes = async (
  title,
  year = "",
  mediaType = "movie",
) => {
  const mediaHint = mediaType === "tv" ? "series" : "movie";
  const queries = [
    `"${title}" ${year} ${mediaHint} behind the scenes`,
    `"${title}" ${year} making of`,
    `"${title}" ${year} BTS featurette`,
  ];

  for (const query of queries) {
    const results = filterRelevantVideos(
      await searchYouTubeVideos(query, {
        maxResults: 10,
        order: "relevance",
        videoDuration: "medium",
      }),
      title,
      year,
      mediaType,
    );

    if (results.length > 0) {
      return results;
    }
  }

  return [];
};

export const searchInterviewsPodcasts = async (
  title,
  year = "",
  cast = [],
  mediaType = "movie",
) => {
  const mediaHint = mediaType === "tv" ? "series" : "movie";
  const castNames = cast
    .slice(0, 2)
    .map((c) => c.name)
    .join(" ");

  const queries = [
    `"${title}" ${year} ${mediaHint} cast interview`,
    `"${title}" ${castNames} interview`,
    `"${title}" ${year} director interview`,
  ];

  for (const query of queries) {
    const results = filterRelevantVideos(
      await searchYouTubeVideos(query, {
        maxResults: 10,
        order: "relevance",
        videoDuration: "medium",
      }),
      title,
      year,
      mediaType,
    );

    if (results.length > 0) {
      return results;
    }
  }

  return [];
};

export const searchFanReactions = async (
  title,
  year = "",
  mediaType = "movie",
) => {
  const mediaHint = mediaType === "tv" ? "tv show" : "movie";
  const queries = [
    `"${title}" ${year} ${mediaHint} review reaction`,
    `"${title}" ${year} ${mediaHint} review`,
    `"${title}" ${year} ending explained`,
  ];

  for (const query of queries) {
    const results = filterRelevantVideos(
      await searchYouTubeVideos(query, {
        maxResults: 10,
        order: "relevance",
        videoDuration: "medium",
      }),
      title,
      year,
      mediaType,
    );

    if (results.length > 0) {
      return results;
    }
  }

  return [];
};

export const searchFestivalsPremieres = async (
  title,
  year = "",
  mediaType = "movie",
) => {
  const mediaHint = mediaType === "tv" ? "series" : "movie";
  const queries = [
    `"${title}" ${year} ${mediaHint} premiere red carpet`,
    `"${title}" ${year} film festival`,
    `"${title}" ${year} press conference`,
  ];

  for (const query of queries) {
    const results = filterRelevantVideos(
      await searchYouTubeVideos(query, {
        maxResults: 10,
        order: "relevance",
      }),
      title,
      year,
      mediaType,
    );

    if (results.length > 0) {
      return results;
    }
  }

  return [];
};

export const formatViewCount = (count) => {
  const num = parseInt(count);
  if (isNaN(num)) return "0";

  if (num >= 1000000000) {
    return (num / 1000000000).toFixed(1) + "B";
  }
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + "M";
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + "K";
  }
  return num.toString();
};

export const parseDuration = (duration) => {
  if (!duration) return "0:00";

  const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return "0:00";

  const hours = parseInt(match[1] || 0);
  const minutes = parseInt(match[2] || 0);
  const seconds = parseInt(match[3] || 0);

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  }
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
};

export const isYouTubeConfigured = () => {
  return API_KEYS.length > 0;
};
