import { generateUserInsights, GENRE_MAP } from "./gemini";
import { fetchDataFromApi } from "./api";

const CACHE_KEY = "cinemate_ai_insights_cache_v4";
const inFlightInsights = new Map();

const GENRE_ID_TO_NAME = Object.entries(GENRE_MAP).reduce(
  (acc, [name, id]) => {
    if (!acc[id]) acc[id] = name;
    return acc;
  },
  {},
);

const hashInput = (obj) => {
  try {
    const str = JSON.stringify(obj);
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = (hash << 5) - hash + str.charCodeAt(i);
      hash |= 0;
    }
    return String(hash);
  } catch {
    return String(Date.now());
  }
};

const extractItemGenreIds = (item) => {
  if (Array.isArray(item?.genre_ids) && item.genre_ids.length > 0) {
    return item.genre_ids;
  }
  if (Array.isArray(item?.genres) && item.genres.length > 0) {
    return item.genres.map((g) => g.id).filter(Boolean);
  }
  return [];
};

const inferMediaType = (item) => {
  if (item?.media_type === "tv" || item?.media_type === "movie") {
    return item.media_type;
  }
  if (item?.first_air_date || (item?.name && !item?.title)) return "tv";
  return "movie";
};

const topGenreIds = (allItems, max = 5) => {
  const counts = {};
  (allItems || []).forEach((item) => {
    extractItemGenreIds(item).forEach((gid) => {
      counts[gid] = (counts[gid] || 0) + 1;
    });
  });
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, max)
    .map(([gid]) => Number(gid));
};

const summarizeItems = (items = [], max = 8) => {
  return items
    .slice(-max)
    .map((m) => {
      const dateStr = m.release_date || m.first_air_date || "";
      const year = dateStr ? dateStr.slice(0, 4) : undefined;
      const userRating = m.review?.rating;
      const reviewNote = m.review?.reviewText?.trim()
        ? m.review.reviewText.trim().slice(0, 80)
        : undefined;
      return {
        title: m.title || m.name,
        type: inferMediaType(m),
        ...(year ? { year } : {}),
        ...(m.vote_average ? { tmdbRating: Number(m.vote_average.toFixed(1)) } : {}),
        ...(userRating ? { userRating } : {}),
        ...(reviewNote ? { reviewNote } : {}),
      };
    })
    .filter((m) => m.title);
};

const computeEraBreakdown = (items = []) => {
  const decades = {};
  items.forEach((item) => {
    const dateStr = item.release_date || item.first_air_date || "";
    const year = parseInt(dateStr.slice(0, 4), 10);
    if (year >= 1920 && year <= 2030) {
      const decade = `${Math.floor(year / 10) * 10}s`;
      decades[decade] = (decades[decade] || 0) + 1;
    }
  });
  return Object.entries(decades)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([decade, count]) => ({ decade, count }));
};

const readCache = () => {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const writeCache = (obj) => {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(obj));
  } catch { }
};

export const clearAIInsightsCache = () => {
  try {
    localStorage.removeItem(CACHE_KEY);
  } catch { }
};

const buildDiscoverParams = (genreIds = []) => {
  return {
    sort_by: "popularity.desc",
    "vote_count.gte": 100,
    "vote_average.gte": 6.5,
    ...(genreIds.length > 0
      ? { with_genres: genreIds.slice(0, 3).join("|") }
      : {}),
    page: 1,
  };
};

const uniqueById = (arr) => {
  const seen = new Set();
  const out = [];
  (arr || []).forEach((it) => {
    const key = `${inferMediaType(it)}_${it.id}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(it);
    }
  });
  return out;
};

export const computeInsightsInput = (
  favorites = [],
  watchLater = [],
  watched = [],
) => {
  const safeFav = Array.isArray(favorites) ? favorites.filter(Boolean) : [];
  const safeWatchLater = Array.isArray(watchLater) ? watchLater.filter(Boolean) : [];
  const safeWatched = Array.isArray(watched) ? watched.filter(Boolean) : [];
  const all = [...safeFav, ...safeWatchLater, ...safeWatched];
  const uniqueAll = uniqueById(all);

  let movieCount = 0;
  let tvCount = 0;
  let ratingSum = 0;
  let ratingCount = 0;

  uniqueAll.forEach((item) => {
    if (inferMediaType(item) === "tv") tvCount += 1;
    else movieCount += 1;
    if (item.vote_average > 0) {
      ratingSum += item.vote_average;
      ratingCount += 1;
    }
  });

  const topGenres = topGenreIds(uniqueAll, 5);

  return {
    counts: {
      favorites: safeFav.length,
      watchLater: safeWatchLater.length,
      watched: safeWatched.length,
    },
    mediaSplit: { movie: movieCount, tv: tvCount },
    averageRating:
      ratingCount > 0 ? Number((ratingSum / ratingCount).toFixed(1)) : null,
    topGenresById: topGenres,
    topGenresByName: topGenres.map((id) => GENRE_ID_TO_NAME[id] || String(id)),
    topEras: computeEraBreakdown(uniqueAll),
    favoritesSample: summarizeItems(safeFav, 10),
    watchedSample: summarizeItems(safeWatched, 10),
    watchLaterSample: summarizeItems(safeWatchLater, 6),
  };
};

export const getCachedInsights = (
  favorites = [],
  watchLater = [],
  watched = [],
  mediaType = "auto",
) => {
  const input = computeInsightsInput(favorites, watchLater, watched);
  const stableKey = hashInput({ ...input, mediaType });
  const cache = readCache();
  return cache[stableKey] || null;
};

export const getAIInsightsWithRecommendations = async (
  favorites,
  watchLater,
  watched,
  { mediaType = "auto" } = {},
) => {
  const input = computeInsightsInput(favorites, watchLater, watched);
  const stableKey = hashInput({ ...input, mediaType });
  const cache = readCache();
  if (cache[stableKey]) {
    return cache[stableKey];
  }

  if (inFlightInsights.has(stableKey)) {
    return inFlightInsights.get(stableKey);
  }

  const promise = (async () => {
    try {
      const insights = await generateUserInsights(input);
      if (!insights) return null;

      const aiGenreIds = (insights.topGenres || [])
        .map((name) => GENRE_MAP[(name || "").toLowerCase()])
        .filter(Boolean);
      const effectiveGenreIds =
        aiGenreIds.length > 0 ? aiGenreIds : input.topGenresById;

      const params = buildDiscoverParams(effectiveGenreIds);

      const wantMovies =
        mediaType === "movie" ||
        (mediaType === "auto" &&
          (input.mediaSplit.movie > 0 || input.mediaSplit.tv === 0));
      const wantTv =
        mediaType === "tv" ||
        (mediaType === "auto" && input.mediaSplit.tv > 0);

      const requests = [];
      if (wantMovies) {
        requests.push(
          fetchDataFromApi("/discover/movie", params)
            .then((d) =>
              (d?.results || []).map((r) => ({ ...r, media_type: "movie" })),
            )
            .catch(() => []),
        );
      }
      if (wantTv) {
        requests.push(
          fetchDataFromApi("/discover/tv", params)
            .then((d) =>
              (d?.results || []).map((r) => ({ ...r, media_type: "tv" })),
            )
            .catch(() => []),
        );
      }

      const batches = await Promise.all(requests);
      let results = [];
      const maxLen = Math.max(0, ...batches.map((b) => b.length));
      for (let i = 0; i < maxLen; i++) {
        for (const batch of batches) {
          if (batch[i]) results.push(batch[i]);
        }
      }

      if (!results.length) {
        const fallbackEndpoint =
          wantTv && !wantMovies ? "/tv/top_rated" : "/movie/top_rated";
        const data = await fetchDataFromApi(fallbackEndpoint, { page: 1 }).catch(
          () => null,
        );
        results = (data?.results || []).map((r) => ({
          ...r,
          media_type: wantTv && !wantMovies ? "tv" : "movie",
        }));
      }

      const ownedKeys = new Set(
        [
          ...(Array.isArray(favorites) ? favorites : []),
          ...(Array.isArray(watchLater) ? watchLater : []),
          ...(Array.isArray(watched) ? watched : []),
        ]
          .filter(Boolean)
          .map((m) => `${inferMediaType(m)}_${m.id}`),
      );
      const recommended = uniqueById(results)
        .filter((r) => !ownedKeys.has(`${inferMediaType(r)}_${r.id}`))
        .slice(0, 20);

      const payload = { insights, recommended };
      cache[stableKey] = payload;
      writeCache(cache);
      return payload;
    } finally {
      inFlightInsights.delete(stableKey);
    }
  })();

  inFlightInsights.set(stableKey, promise);
  return promise;
};
