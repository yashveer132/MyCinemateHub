import { fetchDataFromApi } from "./api";
import { extractSearchParams } from "./gemini";

export const MOOD_KEYWORDS = {
  "feel-good": {
    keywords: ["inspirational", "uplifting", "heartwarming"],
    movieGenres: [35, 10751],
    tvGenres: [35, 10751],
  },
  uplifting: {
    keywords: ["inspirational", "hope", "triumph"],
    movieGenres: [18],
    tvGenres: [18],
  },
  emotional: {
    keywords: ["emotional", "tearjerker", "touching"],
    movieGenres: [18],
    tvGenres: [18],
  },
  heartwarming: {
    keywords: ["heartwarming", "feel good"],
    movieGenres: [10751, 10749],
    tvGenres: [10751, 35],
  },
  dark: {
    keywords: ["dark", "bleak", "noir"],
    movieGenres: [53, 80, 9648],
    tvGenres: [80, 9648, 18],
  },
  intense: {
    keywords: ["intense", "gripping", "powerful"],
    movieGenres: [53, 18],
    tvGenres: [80, 18],
  },
  lighthearted: {
    keywords: ["light", "fun"],
    movieGenres: [35, 10749],
    tvGenres: [35],
  },
  cozy: {
    keywords: ["comfort", "warm"],
    movieGenres: [10749, 35],
    tvGenres: [35, 10751],
  },
  "thought-provoking": {
    keywords: ["philosophical", "existential"],
    movieGenres: [878, 18],
    tvGenres: [10765, 18],
  },
  "mind-bending": {
    keywords: ["mind bender", "plot twist", "nonlinear"],
    movieGenres: [878, 9648, 53],
    tvGenres: [10765, 9648],
  },
  psychological: {
    keywords: ["psychological", "mental"],
    movieGenres: [53, 9648],
    tvGenres: [9648, 18],
  },
  philosophical: {
    keywords: ["philosophy", "existential"],
    movieGenres: [18, 878],
    tvGenres: [18, 10765],
  },
  "slow-burn": {
    keywords: ["slow burn", "atmospheric"],
    movieGenres: [18, 53],
    tvGenres: [18, 9648],
  },
  "fast-paced": {
    keywords: ["fast paced"],
    movieGenres: [28, 53],
    tvGenres: [10759, 80],
  },
  suspenseful: {
    keywords: ["suspense", "tension"],
    movieGenres: [53, 9648],
    tvGenres: [9648, 80],
  },
  atmospheric: {
    keywords: ["atmospheric", "moody"],
    movieGenres: [27, 53],
    tvGenres: [9648, 10765],
  },
  "visually-stunning": {
    keywords: ["visually stunning", "beautiful"],
    voteAvgMin: 7.5,
  },
  cinematic: { keywords: ["cinematic", "epic"], voteAvgMin: 7.0 },
  stylish: { keywords: ["stylish", "visual"], voteAvgMin: 7.0 },
};

export const QUALITY_HEURISTICS = {
  "critically-acclaimed": {
    "vote_average.gte": 8.0,
    "vote_count.gte": 1000,
    sort_by: "vote_average.desc",
  },
  "highly-rated": {
    "vote_average.gte": 7.5,
    "vote_count.gte": 500,
    sort_by: "vote_average.desc",
  },
  "hidden-gems": {
    "vote_average.gte": 7.4,
    "vote_average.lte": 9.0,
    "vote_count.gte": 80,
    "vote_count.lte": 800,
    sort_by: "vote_average.desc",
  },
  underrated: {
    "vote_average.gte": 7.4,
    "vote_count.gte": 80,
    "vote_count.lte": 1200,
    sort_by: "vote_average.desc",
  },
  "cult-classic": {
    "vote_average.gte": 7.0,
    "vote_count.gte": 150,
    "vote_count.lte": 2500,
    isCultClassic: true,
  },
  "binge-worthy": {
    "vote_average.gte": 7.8,
    "vote_count.gte": 300,
    sort_by: "vote_average.desc",
  },
  "award-winners": {
    keywords: ["oscar", "academy award", "golden globe", "cannes"],
    "vote_average.gte": 7.2,
    "vote_count.gte": 500,
    sort_by: "vote_average.desc",
  },
  popular: {
    sort_by: "popularity.desc",
    "vote_count.gte": 100,
  },
};

export const RUNTIME_KEYWORDS = {
  short: { "with_runtime.lte": 95 },
  long: { "with_runtime.gte": 145 },
  epic: { "with_runtime.gte": 170 },
  quick: { "with_runtime.lte": 100 },
  "under-2-hours": { "with_runtime.lte": 120 },
  "over-2-hours": { "with_runtime.gte": 120 },
};

export const CERTIFICATION_KEYWORDS = {
  "family-friendly": { certification_country: "US", "certification.lte": "PG" },
  kids: { certification_country: "US", "certification.lte": "G" },
  mature: { certification_country: "US", "certification.gte": "R" },
  adult: { certification_country: "US", certification: "R" },
};

export const STREAMING_PROVIDERS = {
  netflix: { id: 8, label: "Netflix" },
  "amazon prime": { id: 9, label: "Prime Video" },
  prime: { id: 9, label: "Prime Video" },
  "disney+": { id: 337, label: "Disney+" },
  disney: { id: 337, label: "Disney+" },
  max: { id: 1899, label: "Max" },
  hbo: { id: 1899, label: "Max" },
  "apple tv": { id: 350, label: "Apple TV+" },
  apple: { id: 350, label: "Apple TV+" },
  hulu: { id: 15, label: "Hulu" },
};

export const LANGUAGE_MAP = {
  korean: "ko",
  japanese: "ja",
  anime: "ja",
  french: "fr",
  spanish: "es",
  hindi: "hi",
  bollywood: "hi",
  tamil: "ta",
  telugu: "te",
  german: "de",
  italian: "it",
  chinese: "zh",
  mandarin: "zh",
  cantonese: "zh",
  arabic: "ar",
  russian: "ru",
  portuguese: "pt",
  thai: "th",
  vietnamese: "vi",
};

export const GENRE_KEYWORDS = {
  28: ["action", "fight", "fighting", "warrior", "explosive", "combat", "battles"],
  12: ["adventure", "quest", "exploration", "journey", "expedition"],
  16: ["animation", "animated", "anime", "cartoon"],
  35: ["comedy", "funny", "humor", "hilarious", "laugh", "laughs", "comedic", "sitcom"],
  80: ["crime", "heist", "gangster", "mafia", "police", "detective", "noir"],
  99: ["documentary", "real life", "biography", "biopic", "true story"],
  18: ["drama", "sad", "emotional", "touching", "intense", "dramatic"],
  10751: ["family", "kids", "children"],
  14: ["fantasy", "magic", "mythology", "magical", "mythical"],
  36: ["history", "historical", "period", "era"],
  27: ["horror", "scary", "spooky", "ghost", "creepy", "slasher", "terror"],
  9648: ["mystery", "puzzle", "clue", "whodunit", "detective"],
  10749: ["romance", "romantic", "love", "cozy", "relationship", "rom-com"],
  878: ["sci-fi", "scifi", "science fiction", "space", "alien", "future", "dystopian"],
  53: ["thriller", "suspense", "tension", "suspenseful"],
  10752: ["war", "battle", "military", "soldier"],
  37: ["western", "cowboy", "wild west"],
};

export const TV_GENRE_KEYWORDS = {
  10759: ["action", "adventure", "quest"],
  16: ["animation", "animated", "anime", "cartoon"],
  35: ["comedy", "funny", "humor", "sitcom"],
  80: ["crime", "police", "heist", "detective", "true crime"],
  99: ["documentary", "docuseries"],
  18: ["drama", "sad", "emotional", "prestige"],
  10751: ["family", "kids"],
  10762: ["kids", "children"],
  9648: ["mystery", "whodunit"],
  10765: ["sci-fi", "scifi", "science fiction", "fantasy", "magic", "space"],
  10768: ["war", "politics", "political"],
};

export const PRODUCTION_COMPANIES = {
  a24: 41077,
  pixar: 3,
  marvel: 420,
  disney: 2,
  "warner bros": 174,
  warner: 174,
  universal: 33,
  paramount: 4,
  sony: 34,
  fox: 25,
  dreamworks: 521,
  blumhouse: 3172,
  netflix: 213,
  hbo: 3268,
  apple: 2552,
  amazon: 11073,
};

export const CREW_ROLES = {
  directed: "director",
  director: "director",
  cinematography: "director of photography",
  cinematographer: "director of photography",
  "shot by": "director of photography",
  "music by": "original music composer",
  composer: "original music composer",
  soundtrack: "original music composer",
  "written by": "screenplay",
  writer: "screenplay",
  produced: "producer",
  producer: "producer",
};

export const LIVE_ONLINE_PLAYLISTS = [
  {
    id: "trending_all_week",
    title: "Trending This Week (Movies & TV)",
    subtitle: "Live global popularity",
    endpoint: "/trending/all/week",
    mediaType: "mixed",
    badge: "LIVE",
  },
  {
    id: "now_playing_movies",
    title: "Now Playing in Theaters",
    subtitle: "Current box office releases",
    endpoint: "/movie/now_playing",
    mediaType: "movie",
    badge: "THEATERS",
  },
  {
    id: "on_air_tv",
    title: "On Air TV Tonight",
    subtitle: "Currently airing episodes",
    endpoint: "/tv/on_the_air",
    mediaType: "tv",
    badge: "ON AIR",
  },
  {
    id: "top_rated_movies",
    title: "Top Rated Movies of All Time",
    subtitle: "Highest TMDB user scores",
    endpoint: "/movie/top_rated",
    mediaType: "movie",
    badge: "CLASSICS",
  },
  {
    id: "top_rated_tv",
    title: "Top Rated TV Series",
    subtitle: "Greatest shows ever made",
    endpoint: "/tv/top_rated",
    mediaType: "tv",
    badge: "PRESTIGE",
  },
  {
    id: "upcoming_movies",
    title: "Upcoming & Anticipated",
    subtitle: "Coming soon to theaters",
    endpoint: "/movie/upcoming",
    mediaType: "movie",
    badge: "SOON",
  },
];

export const PREBUILT_PLAYLISTS = {
  movie: [
    {
      id: "prebuilt_m_mindbend",
      title: "Mind-Bending Sci-Fi",
      query: "mind-bending sci-fi movies",
      tag: "Sci-Fi",
    },
    {
      id: "prebuilt_m_90min",
      title: "90-Minute Quick Watches",
      query: "short highly rated movies under 95 minutes",
      tag: "Quick",
    },
    {
      id: "prebuilt_m_gems",
      title: "Hidden Gems (7.4+)",
      query: "hidden gems movies",
      tag: "Underrated",
    },
    {
      id: "prebuilt_m_korean",
      title: "Korean Thriller Night",
      query: "korean thriller movies",
      tag: "International",
    },
    {
      id: "prebuilt_m_cozy",
      title: "Weekend Comfort Movies",
      query: "feel-good cozy comedy movies",
      tag: "Comfort",
    },
    {
      id: "prebuilt_m_a24",
      title: "A24 Indie Essentials",
      query: "A24 critically acclaimed movies",
      tag: "Studio",
    },
  ],
  tv: [
    {
      id: "prebuilt_t_mini",
      title: "Bingeable Mini-Series",
      query: "binge-worthy mini-series shows",
      tag: "Limited",
    },
    {
      id: "prebuilt_t_prestige",
      title: "Prestige Crime & Drama",
      query: "critically acclaimed crime drama series",
      tag: "Prestige",
    },
    {
      id: "prebuilt_t_sitcom",
      title: "Comfort Sitcoms",
      query: "feel-good comedy sitcom series",
      tag: "Comfort",
    },
    {
      id: "prebuilt_t_scifi",
      title: "Mind-Bending Sci-Fi Series",
      query: "mind-bending sci-fi mystery series",
      tag: "Mystery",
    },
    {
      id: "prebuilt_t_anime",
      title: "Top Japanese Anime Series",
      query: "top anime series",
      tag: "Anime",
    },
    {
      id: "prebuilt_t_heist",
      title: "Shows Like Money Heist",
      query: "shows like money heist",
      tag: "Heist",
    },
  ],
};

export const parseSmartQuery = async (query, mixerOptions = {}) => {
  const lowerQ = (query || "").toLowerCase().trim();

  const result = {
    mediaType:
      mixerOptions.mediaType && mixerOptions.mediaType !== "mixed"
        ? mixerOptions.mediaType
        : "movie",
    explicitMediaType: false,
    isMixed: mixerOptions.mediaType === "mixed",
    isSimilarity: false,
    similarTitles: [],
    person: null,
    crewRole: null,
    tmdbParams: {},
    keywords: [],
    negativeKeywords: [],
    company: null,
    collection: null,
    complexQuery: false,
    hasDeterministicIntent: false,
  };

  const mentionsMovie = /\b(movies?|films?|mvoes?|movi|flicks?)\b/i.test(lowerQ);
  const mentionsTv = /\b(tv\s*shows?|tv\s*series|shows?|series|sitcoms?|anime|episodes?)\b/i.test(lowerQ);

  if (mentionsTv && !mentionsMovie) {
    result.mediaType = "tv";
    result.explicitMediaType = true;
  } else if (mentionsMovie && !mentionsTv) {
    result.mediaType = "movie";
    result.explicitMediaType = true;
  }

  const similarityRegex =
    /(?:movies?|films?|shows?|series)?\s*(?:like|liek|similar to|recommendations for)\s+(.+)/i;
  const simMatch = (query || "").match(similarityRegex);
  if (simMatch && simMatch[1]) {
    const cleanTitle = simMatch[1]
      .replace(/\b(?:but|and)\s+(?:shorter|longer|faster|newer|older|better|not\s+.+|without\s+.+)$/i, "")
      .trim();
    if (cleanTitle) {
      result.isSimilarity = true;
      result.similarTitles = [cleanTitle];
      result.hasDeterministicIntent = true;
      if (/\b(?:shorter|quick|under\s+\d+)\b/i.test(lowerQ)) {
        result.tmdbParams["with_runtime.lte"] = 110;
      }
      return result;
    }
  }

  const notRegex =
    /\b(?:but not|without|not|no|exclude)\s+([a-z]+(?:\s+[a-z]+)*)/gi;
  let notMatch;
  while ((notMatch = notRegex.exec(lowerQ)) !== null) {
    result.negativeKeywords.push(notMatch[1].trim());
  }

  let personName = null;
  let detectedRole = null;

  for (const [keyword, role] of Object.entries(CREW_ROLES)) {
    const regex = new RegExp(`\\b${keyword}\\s+by\\s+([a-zA-Z\\s]+)`, "i");
    const match = (query || "").match(regex);
    if (match && match[1]) {
      personName = match[1].trim();
      detectedRole = role;
      break;
    }
  }

  if (!personName) {
    const actorRegex = /(?:starring|with|featuring)\s+([a-zA-Z\s]+)/i;
    const byRegex = /(?:directed by|by)\s+([a-zA-Z\s]+)/i;
    const moviesByRegex = /\b([a-zA-Z\s]+?)\s+(?:movies|shows|films|series)\b/i;

    const actorMatch = (query || "").match(actorRegex);
    const byMatch = (query || "").match(byRegex);
    const moviesByMatch = (query || "").match(moviesByRegex);

    if (actorMatch && actorMatch[1]) {
      personName = actorMatch[1].trim();
      detectedRole = "actor";
    } else if (byMatch && byMatch[1]) {
      personName = byMatch[1].trim();
      detectedRole = "director";
    } else if (
      moviesByMatch &&
      moviesByMatch[1] &&
      !isCommonAdjective(moviesByMatch[1].toLowerCase().trim())
    ) {
      personName = moviesByMatch[1].trim();
      detectedRole = "director";
    }
  }

  if (personName) {
    try {
      const searchRes = await fetchDataFromApi("/search/person", {
        query: personName,
        page: 1,
      });
      if (searchRes?.results?.length > 0) {
        result.person = searchRes.results[0].name;
        result.personId = searchRes.results[0].id;
        result.crewRole = detectedRole;
        result.hasDeterministicIntent = true;
        return result;
      }
    } catch {
    }
  }

  for (const [companyName, companyId] of Object.entries(PRODUCTION_COMPANIES)) {
    if (lowerQ.includes(companyName)) {
      result.company = companyId;
      result.tmdbParams.with_companies = companyId;
      break;
    }
  }

  for (const [providerKey, prov] of Object.entries(STREAMING_PROVIDERS)) {
    if (lowerQ.includes(providerKey)) {
      result.tmdbParams.with_watch_providers = prov.id;
      result.tmdbParams.watch_region = "US";
      break;
    }
  }

  if (mixerOptions.providerId) {
    result.tmdbParams.with_watch_providers = mixerOptions.providerId;
    result.tmdbParams.watch_region = "US";
  }

  for (const [quality, filters] of Object.entries(QUALITY_HEURISTICS)) {
    const qualityWords = quality.split("-");
    if (qualityWords.every((word) => lowerQ.includes(word))) {
      const { isCultClassic, ...tmdbFilters } = filters;
      delete tmdbFilters.keywords;
      Object.assign(result.tmdbParams, tmdbFilters);
      if (isCultClassic) {
        const tenYearsAgo = new Date(
          Date.now() - 10 * 365 * 24 * 60 * 60 * 1000,
        )
          .toISOString()
          .split("T")[0];
        if (result.mediaType === "tv") {
          result.tmdbParams["first_air_date.lte"] = tenYearsAgo;
        } else {
          result.tmdbParams["primary_release_date.lte"] = tenYearsAgo;
        }
      }
      result.complexQuery = true;
      break;
    }
  }

  if (result.mediaType === "tv") {
    if (
      lowerQ.includes("mini-series") ||
      lowerQ.includes("miniseries") ||
      lowerQ.includes("limited series")
    ) {
      result.tmdbParams.with_type = 2;
    }
    if (lowerQ.includes("ended") || lowerQ.includes("completed")) {
      result.tmdbParams.with_status = 3;
    }
  }

  const moodSource = mixerOptions.mood || null;
  for (const [mood, data] of Object.entries(MOOD_KEYWORDS)) {
    const matchesMood =
      (moodSource && mood === moodSource) ||
      lowerQ.includes(mood.replace(/-/g, " ")) ||
      lowerQ.includes(mood);
    if (matchesMood) {
      if (data.keywords) result.keywords.push(...data.keywords);
      const moodGenres =
        result.mediaType === "tv" ? data.tvGenres : data.movieGenres;
      if (moodGenres && !result.tmdbParams.with_genres) {
        result.tmdbParams.with_genres = moodGenres.join("|");
      }
      if (data.voteAvgMin) {
        result.tmdbParams["vote_average.gte"] = data.voteAvgMin;
      }
      result.complexQuery = true;
    }
  }

  const detectedGenres = [];
  const genreMapToUse =
    result.mediaType === "tv" ? TV_GENRE_KEYWORDS : GENRE_KEYWORDS;

  for (const [id, keywords] of Object.entries(genreMapToUse)) {
    if (keywords.some((kw) => lowerQ.includes(kw))) {
      detectedGenres.push(id);
    }
  }

  if (detectedGenres.length > 0 && !result.tmdbParams.with_genres) {
    result.tmdbParams.with_genres = detectedGenres.join(",");
  }

  for (const [keyword, filter] of Object.entries(RUNTIME_KEYWORDS)) {
    if (lowerQ.includes(keyword.replace(/-/g, " ")) || lowerQ.includes(keyword)) {
      Object.assign(result.tmdbParams, filter);
      break;
    }
  }

  if (result.mediaType === "movie") {
    if (mixerOptions.runtime === "short") {
      result.tmdbParams["with_runtime.lte"] = 100;
    } else if (mixerOptions.runtime === "medium") {
      result.tmdbParams["with_runtime.gte"] = 100;
      result.tmdbParams["with_runtime.lte"] = 140;
    } else if (mixerOptions.runtime === "epic") {
      result.tmdbParams["with_runtime.gte"] = 140;
    }
  }

  const runtimeMatch = lowerQ.match(/under\s+(\d+)\s*(?:min|minutes)/);
  if (runtimeMatch) {
    result.tmdbParams["with_runtime.lte"] = parseInt(runtimeMatch[1], 10);
  }
  const runtimeOverMatch = lowerQ.match(/over\s+(\d+)\s*(?:min|minutes)/);
  if (runtimeOverMatch) {
    result.tmdbParams["with_runtime.gte"] = parseInt(runtimeOverMatch[1], 10);
  }

  for (const [keyword, filter] of Object.entries(CERTIFICATION_KEYWORDS)) {
    if (lowerQ.includes(keyword.replace(/-/g, " "))) {
      Object.assign(result.tmdbParams, filter);
      break;
    }
  }

  const yearMatch = (query || "").match(/\b(19|20)\d{2}\b/);
  if (yearMatch) {
    const yr = yearMatch[0];
    if (result.mediaType === "tv") {
      result.tmdbParams.first_air_date_year = yr;
    } else {
      result.tmdbParams.primary_release_year = yr;
    }
  }

  const decadeStr =
    mixerOptions.era && mixerOptions.era !== "all"
      ? mixerOptions.era
      : (query || "").match(/\b(19|20)?\d{1,2}s\b/)?.[0];

  if (decadeStr) {
    let startYear;
    let endYear;
    if (decadeStr === "classic") {
      startYear = 1950;
      endYear = 1989;
    } else {
      const decadeNum = parseInt(decadeStr.replace("s", ""), 10);
      startYear =
        decadeNum < 100
          ? decadeNum >= 70
            ? 1900 + decadeNum
            : 2000 + decadeNum
          : decadeNum;
      endYear = startYear + 9;
    }

    if (result.mediaType === "movie") {
      result.tmdbParams["primary_release_date.gte"] = `${startYear}-01-01`;
      result.tmdbParams["primary_release_date.lte"] = `${endYear}-12-31`;
    } else {
      result.tmdbParams["first_air_date.gte"] = `${startYear}-01-01`;
      result.tmdbParams["first_air_date.lte"] = `${endYear}-12-31`;
    }
  }

  for (const [word, code] of Object.entries(LANGUAGE_MAP)) {
    if (lowerQ.includes(word)) {
      result.tmdbParams.with_original_language = code;
      break;
    }
  }

  if (!result.tmdbParams.sort_by) {
    if (
      lowerQ.match(
        /best|top|highest\s*rated?|higehst\s*rates?|rated|rating|imdb|award|oscar|academy|acclaimed/,
      )
    ) {
      result.tmdbParams.sort_by = "vote_average.desc";
      if (!result.tmdbParams["vote_count.gte"]) {
        result.tmdbParams["vote_count.gte"] = 150;
      }
      result.hasDeterministicIntent = true;
    } else if (lowerQ.match(/new|latest|recent/)) {
      result.tmdbParams.sort_by =
        result.mediaType === "tv" ? "first_air_date.desc" : "release_date.desc";
      result.hasDeterministicIntent = true;
    } else {
      result.tmdbParams.sort_by = "popularity.desc";
    }
  }

  if (
    result.company ||
    result.tmdbParams.with_genres ||
    result.tmdbParams.with_watch_providers ||
    result.tmdbParams.with_original_language ||
    result.tmdbParams.primary_release_year ||
    result.tmdbParams.first_air_date_year ||
    result.tmdbParams["primary_release_date.gte"] ||
    result.tmdbParams["first_air_date.gte"] ||
    result.tmdbParams["with_runtime.lte"] ||
    result.tmdbParams["with_runtime.gte"] ||
    result.tmdbParams.with_type ||
    result.tmdbParams.with_status ||
    result.complexQuery
  ) {
    result.hasDeterministicIntent = true;
  }

  return result;
};

const AI_CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export const tryCachedAiFallback = async (query) => {
  const trimmed = (query || "").trim();
  if (!trimmed || !import.meta.env.VITE_GEMINI_API_KEY) return null;

  const cacheKey = `cinemate_ai_query_cache_${trimmed.toLowerCase()}`;
  try {
    const raw = localStorage.getItem(cacheKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Date.now() - parsed.ts < AI_CACHE_TTL_MS && parsed.data) {
        return parsed.data;
      }
    }
  } catch {
  }

  try {
    const aiRes = await extractSearchParams(trimmed);
    if (aiRes && !aiRes.fallback && aiRes.tmdbParams) {
      try {
        localStorage.setItem(
          cacheKey,
          JSON.stringify({ ts: Date.now(), data: aiRes }),
        );
      } catch {
      }
      return aiRes;
    }
  } catch {
    return null;
  }
  return null;
};

const isCommonAdjective = (word) => {
  const commonWords = [
    "top",
    "best",
    "new",
    "horror",
    "scifi",
    "sci-fi",
    "action",
    "comedy",
    "romance",
    "romantic",
    "thriller",
    "drama",
    "animated",
    "animation",
    "fantasy",
    "family",
    "korean",
    "japanese",
    "french",
    "spanish",
    "hindi",
    "great",
    "good",
    "classic",
    "old",
    "recent",
    "short",
    "binge-worthy",
    "critically",
    "acclaimed",
    "feel-good",
    "mind-bending",
  ];
  return commonWords.includes(word);
};

export const applyNegativeFilters = (parsedResult) => {
  if (parsedResult.negativeKeywords.length === 0) return parsedResult;

  const genreMapToUse =
    parsedResult.mediaType === "tv" ? TV_GENRE_KEYWORDS : GENRE_KEYWORDS;
  const excludedGenres = [];

  for (const negKeyword of parsedResult.negativeKeywords) {
    for (const [genreId, keywords] of Object.entries(genreMapToUse)) {
      if (keywords.includes(negKeyword)) {
        excludedGenres.push(genreId);
      }
    }
  }

  if (excludedGenres.length > 0) {
    parsedResult.tmdbParams.without_genres = excludedGenres.join(",");
  }

  return parsedResult;
};
