const YOUTUBE_API_KEY = import.meta.env.VITE_YOUTUBE_API_KEY || "";
const YOUTUBE_BASE_URL = "https://www.googleapis.com/youtube/v3";

export const searchYouTubeVideos = async (query, options = {}) => {
  if (!YOUTUBE_API_KEY) {
    console.warn("YouTube API key not configured");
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
      key: YOUTUBE_API_KEY,
    });

    const response = await fetch(`${YOUTUBE_BASE_URL}/search?${params}`);

    if (!response.ok) {
      throw new Error(`YouTube API error: ${response.status}`);
    }

    const data = await response.json();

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
    console.error("Error searching YouTube:", error);
    return [];
  }
};

export const searchMovieInterviews = async (movieTitle, directorName = "") => {
  const queries = [
    `"${movieTitle}" cast interview`,
    `"${movieTitle}" ${directorName} interview`.trim(),
    `"${movieTitle}" actor interview`,
    `"${movieTitle}" press junket`,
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

    return uniqueResults.slice(0, 12); // Return top 12 unique results
  } catch (error) {
    console.error("Error searching movie interviews:", error);
    return [];
  }
};

export const searchBehindTheScenes = async (movieTitle, year = "") => {
  const queries = [
    `"${movieTitle}" ${year} behind the scenes`.trim(),
    `"${movieTitle}" ${year} making of`.trim(),
    `"${movieTitle}" ${year} BTS footage`.trim(),
    `"${movieTitle}" ${year} on set`.trim(),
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

    return uniqueResults.slice(0, 12);
  } catch (error) {
    console.error("Error searching behind the scenes:", error);
    return [];
  }
};

export const searchPodcasts = async (subject) => {
  const queries = [
    `${subject} podcast`,
    `${subject} film review podcast`,
    `${subject} discussion podcast`,
  ];

  try {
    const allResults = await Promise.all(
      queries.map((query) =>
        searchYouTubeVideos(query, {
          maxResults: 5,
          order: "relevance",
          videoDuration: "medium",
        }),
      ),
    );

    const flatResults = allResults.flat();
    const uniqueResults = Array.from(
      new Map(flatResults.map((item) => [item.id, item])).values(),
    );

    return uniqueResults.slice(0, 10);
  } catch (error) {
    console.error("Error searching podcasts:", error);
    return [];
  }
};

export const isYouTubeConfigured = () => {
  return YOUTUBE_API_KEY && YOUTUBE_API_KEY.length > 0;
};
