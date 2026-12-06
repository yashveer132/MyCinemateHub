import { fetchDataFromApi } from "./api";

// ============================================================================
// COMPREHENSIVE KEYWORD MAPPINGS FOR SMART PLAYLIST PARSING
// ============================================================================

// MOOD & THEME KEYWORDS - Maps abstract concepts to TMDB keywords/filters
export const MOOD_KEYWORDS = {
  // Emotional moods
  "feel-good": { keywords: ["inspirational", "uplifting", "heartwarming"], genres: [35, 10749] },
  "uplifting": { keywords: ["inspirational", "hope", "triumph"], genres: [18] },
  "emotional": { keywords: ["emotional", "tearjerker", "touching"], genres: [18] },
  "heartwarming": { keywords: ["heartwarming", "feel good"], genres: [10751, 10749] },
  "dark": { keywords: ["dark", "bleak", "noir"], genres: [53, 27, 80] },
  "intense": { keywords: ["intense", "gripping", "powerful"], genres: [53, 18] },
  "lighthearted": { keywords: ["light", "fun"], genres: [35, 10749] },
  "cozy": { keywords: ["comfort", "warm"], genres: [10749, 35] },
  
  // Intellectual/Cerebral
  "thought-provoking": { keywords: ["philosophical", "existential"], genres: [878, 18] },
  "mind-bending": { keywords: ["mind bender", "plot twist", "nonlinear"], genres: [878, 9648] },
  "psychological": { keywords: ["psychological", "mental"], genres: [53, 27] },
  "philosophical": { keywords: ["philosophy", "existential"], genres: [18, 878] },
  
  // Pacing/Style
  "slow-burn": { keywords: ["slow burn", "atmospheric"], genres: [18, 53] },
  "fast-paced": { keywords: ["fast paced"], genres: [28, 53] },
  "suspenseful": { keywords: ["suspense", "tension"], genres: [53] },
  "atmospheric": { keywords: ["atmospheric", "moody"], genres: [27, 53] },
  
  // Visual/Technical
  "visually-stunning": { keywords: ["visually stunning", "beautiful"], voteAvgMin: 7.5 },
  "cinematic": { keywords: ["cinematic", "epic"], voteAvgMin: 7.0 },
  "stylish": { keywords: ["stylish", "visual"], voteAvgMin: 7.0 },
};

// QUALITY DESCRIPTORS - Heuristics for quality-based queries
export const QUALITY_HEURISTICS = {
  "critically-acclaimed": {
    vote_average_gte: 8.0,
    vote_count_gte: 1000,
    sort_by: "vote_average.desc"
  },
  "highly-rated": {
    vote_average_gte: 7.5,
    vote_count_gte: 500,
    sort_by: "vote_average.desc"
  },
  "hidden-gems": {
    vote_average_gte: 7.5,
    vote_average_lte: 9.0,
    vote_count_gte: 50,
    vote_count_lte: 500,
    sort_by: "vote_average.desc"
  },
  "underrated": {
    vote_average_gte: 7.5,
    vote_count_gte: 50,
    vote_count_lte: 1000,
    sort_by: "vote_average.desc"
  },
  "cult-classic": {
    vote_average_gte: 7.0,
    vote_count_gte: 100,
    vote_count_lte: 2000,
    // Additional filter: older than 10 years
    primary_release_date_lte: new Date(Date.now() - 10 * 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  },
  "award-winners": {
    keywords: ["oscar", "academy award", "golden globe", "cannes"],
    vote_average_gte: 7.0,
    sort_by: "vote_average.desc"
  },
  "popular": {
    sort_by: "popularity.desc",
    vote_count_gte: 100
  }
};

// RUNTIME KEYWORDS
export const RUNTIME_KEYWORDS = {
  "short": { with_runtime_lte: 90 },
  "long": { with_runtime_gte: 150 },
  "epic": { with_runtime_gte: 180 },
  "quick": { with_runtime_lte: 100 },
  "under-2-hours": { with_runtime_lte: 120 },
  "over-2-hours": { with_runtime_gte: 120 },
};

// CERTIFICATION/CONTENT KEYWORDS
export const CERTIFICATION_KEYWORDS = {
  "family-friendly": { certification_country: "US", certification_lte: "PG" },
  "kids": { certification_country: "US", certification_lte: "G" },
  "mature": { certification_country: "US", certification_gte: "R" },
  "adult": { certification_country: "US", certification: "R" },
};

// LANGUAGE MAP (from original, expanded)
export const LANGUAGE_MAP = {
  korean: "ko",
  japanese: "ja",
  french: "fr",
  spanish: "es",
  hindi: "hi",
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

// GENRE KEYWORDS (Enhanced from original)
export const GENRE_KEYWORDS = {
  28: ["action", "fight", "fighting", "warrior", "explosive", "combat", "battles"],
  12: ["adventure", "quest", "exploration", "journey", "expedition"],
  16: ["animation", "animated", "anime", "cartoon"],
  35: ["comedy", "funny", "humor", "hilarious", "laugh", "laughs", "comedic"],
  80: ["crime", "heist", "gangster", "mafia", "police", "detective", "noir"],
  99: ["documentary", "real life", "biography", "biopic", "true story"],
  18: ["drama", "sad", "emotional", "touching", "intense", "dramatic"],
  10751: ["family", "kids", "children"],
  14: ["fantasy", "magic", "mythology", "magical", "mythical"],
  36: ["history", "historical", "period", "era"],
  27: ["horror", "scary", "spooky", "ghost", "creepy", "slasher", "terror"],
  9648: ["mystery", "puzzle", "clue", "whodunit", "detective"],
  10749: ["romance", "romantic", "love", "cozy", "relationship"],
  878: ["sci-fi", "scifi", "science fiction", "space", "alien", "future", "dystopian"],
  53: ["thriller", "suspense", "tension", "suspenseful"],
  10752: ["war", "battle", "military", "soldier"],
  37: ["western", "cowboy", "wild west"],
};

export const TV_GENRE_KEYWORDS = {
  10759: ["action", "adventure", "quest"],
  16: ["animation", "animated", "anime", "cartoon"],
  35: ["comedy", "funny", "humor", "sitcom"],
  80: ["crime", "police", "heist", "detective"],
  99: ["documentary"],
  18: ["drama", "sad", "emotional"],
  10751: ["family", "kids"],
  10762: ["kids", "children"],
  9648: ["mystery", "whodunit"],
  10765: ["sci-fi", "scifi", "science fiction", "fantasy", "magic", "space"],
  10768: ["war", "politics", "political"],
};

// ============================================================================
// PRODUCTION COMPANIES (for studio-based queries)
// ============================================================================
export const PRODUCTION_COMPANIES = {
  "a24": 41077,
  "pixar": 3,
  "marvel": 420,
  "disney": 2,
  "warner": 174,
  "warner bros": 174,
  "universal": 33,
  "paramount": 4,
  "sony": 34,
  "fox": 25,
  "dreamworks": 521,
  "blumhouse": 3172,
  "netflix": 213,
  "hbo": 3268,
  "apple": 2552,
  "amazon": 11073,
};

// ============================================================================
// CREW ROLE DETECTION
// ============================================================================
export const CREW_ROLES = {
  "directed": "director",
  "director": "director",
  "cinematography": "director of photography",
  "cinematographer": "director of photography",
  "shot by": "director of photography",
  "music by": "original music composer",
  "composer": "original music composer",
  "soundtrack": "original music composer",
  "written by": "screenplay",
  "writer": "screenplay",
  "produced": "producer",
  "producer": "producer",
};

// ============================================================================
// MAIN PARSING FUNCTION
// ============================================================================
export const parseSmartQuery = async (query) => {
  const lowerQ = query.toLowerCase().trim();
  
  const result = {
    mediaType: "movie",
    isSimilarity: false,
    similarTitles: [],
    person: null,
    crewRole: null,
    tmdbParams: {},
    keywords: [],
    negativeKeywords: [],
    company: null,
    collection: null,
    complexQuery: false
  };

  // =========================================================================
  // 1. MEDIA TYPE DETECTION
  // =========================================================================
  if (
    lowerQ.includes("tv show") ||
    lowerQ.includes("tv series") ||
    lowerQ.includes("show") ||
    lowerQ.includes("series") ||
    lowerQ.includes("episode")
  ) {
    result.mediaType = "tv";
  }

  // =========================================================================
  // 2. SIMILARITY SEARCH (movies like X)
  // =========================================================================
  const similarityRegex = /(?:movies?|shows?|series)?\s*(?:like|similar to|recommendations for)\s+(.+)/i;
  const simMatch = query.match(similarityRegex);
  if (simMatch && simMatch[1]) {
    result.isSimilarity = true;
    result.similarTitles = [simMatch[1].trim()];
    return result;
  }

  // =========================================================================
  // 3. NOT CONDITIONS (negative filtering)
  // =========================================================================
  const notRegex = /\b(?:but not|without|not|no|exclude)\s+([a-z]+(?:\s+[a-z]+)*)/gi;
  let notMatch;
  while ((notMatch = notRegex.exec(lowerQ)) !== null) {
    const negTerm = notMatch[1].trim();
    result.negativeKeywords.push(negTerm);
  }

  // =========================================================================
  // 4. PERSON SEARCH (actors, directors, crew)
  // =========================================================================
  let personName = null;
  let detectedRole = null;
  
  // Check for crew roles
  for (const [keyword, role] of Object.entries(CREW_ROLES)) {
    const regex = new RegExp(`\\b${keyword}\\s+by\\s+([a-zA-Z\\s]+)`, "i");
    const match = query.match(regex);
    if (match && match[1]) {
      personName = match[1].trim();
      detectedRole = role;
      break;
    }
  }
  
  // Fallback to general person search
  if (!personName) {
    const byRegex = /(?:directed by|starring|by|with|featuring)\s+([a-zA-Z\s]+)/i;
    const moviesByRegex = /\b([a-zA-Z\s]+?)\s+(?:movies|shows|films|series)\b/i;
    
    const byMatch = query.match(byRegex);
    const moviesByMatch = query.match(moviesByRegex);
    
    if (byMatch && byMatch[1]) {
      personName = byMatch[1].trim();
      detectedRole = "director"; // Default assumption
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
        return result;
      }
    } catch (e) {
      console.warn("Error searching person:", e);
    }
  }

  // =========================================================================
  // 5. PRODUCTION COMPANY DETECTION
  // =========================================================================
  for (const [companyName, companyId] of Object.entries(PRODUCTION_COMPANIES)) {
    if (lowerQ.includes(companyName)) {
      result.company = companyId;
      result.tmdbParams.with_companies = companyId;
      break;
    }
  }

  // =========================================================================
  // 6. QUALITY HEURISTICS
  // =========================================================================
  for (const [quality, filters] of Object.entries(QUALITY_HEURISTICS)) {
    const qualityWords = quality.split("-");
    if (qualityWords.every(word => lowerQ.includes(word))) {
      Object.assign(result.tmdbParams, filters);
      result.complexQuery = true;
      break;
    }
  }

  // =========================================================================
  // 7. MOOD & THEME DETECTION
  // =========================================================================
  for (const [mood, data] of Object.entries(MOOD_KEYWORDS)) {
    if (lowerQ.includes(mood.replace(/-/g, " "))) {
      if (data.keywords) result.keywords.push(...data.keywords);
      if (data.genres && !result.tmdbParams.with_genres) {
        result.tmdbParams.with_genres = data.genres.join(",");
      }
      if (data.voteAvgMin) {
        result.tmdbParams["vote_average.gte"] = data.voteAvgMin;
      }
      result.complexQuery = true;
    }
  }

  // =========================================================================
  // 8. GENRE DETECTION
  // =========================================================================
  const detectedGenres = [];
  const genreMapToUse = result.mediaType === "tv" ? TV_GENRE_KEYWORDS : GENRE_KEYWORDS;
  
  for (const [id, keywords] of Object.entries(genreMapToUse)) {
    if (keywords.some(kw => lowerQ.includes(kw))) {
      detectedGenres.push(id);
    }
  }
  
  if (detectedGenres.length > 0 && !result.tmdbParams.with_genres) {
    result.tmdbParams.with_genres = detectedGenres.join(",");
  }

  // =========================================================================
  // 9. RUNTIME DETECTION
  // =========================================================================
  for (const [keyword, filter] of Object.entries(RUNTIME_KEYWORDS)) {
    if (lowerQ.includes(keyword.replace(/-/g, " "))) {
      Object.assign(result.tmdbParams, filter);
      break;
    }
  }
  
  // Explicit runtime patterns
  const runtimeMatch = lowerQ.match(/under\s+(\d+)\s*(?:min|minutes)/);
  if (runtimeMatch) {
    result.tmdbParams.with_runtime_lte = parseInt(runtimeMatch[1]);
  }
  const runtimeOverMatch = lowerQ.match(/over\s+(\d+)\s*(?:min|minutes)/);
  if (runtimeOverMatch) {
    result.tmdbParams.with_runtime_gte = parseInt(runtimeOverMatch[1]);
  }

  // =========================================================================
  // 10. CERTIFICATION/CONTENT RATING
  // =========================================================================
  for (const [keyword, filter] of Object.entries(CERTIFICATION_KEYWORDS)) {
    if (lowerQ.includes(keyword.replace(/-/g, " "))) {
      Object.assign(result.tmdbParams, filter);
      break;
    }
  }

  // =========================================================================
  // 11. YEAR/DECADE DETECTION
  // =========================================================================
  const yearMatch = query.match(/\b(19|20)\d{2}\b/);
  if (yearMatch) {
    const yr = yearMatch[0];
    if (result.mediaType === "tv") {
      result.tmdbParams.first_air_date_year = yr;
    } else {
      result.tmdbParams.primary_release_year = yr;
    }
  }

  const decadeMatch = query.match(/\b(19|20)?\d{1,2}s\b/);
  if (decadeMatch) {
    const decadeStr = decadeMatch[0];
    const decadeNum = parseInt(decadeStr.replace("s", ""));
    const startYear =
      decadeNum < 100
        ? decadeNum >= 70
          ? 1900 + decadeNum
          : 2000 + decadeNum
        : decadeNum;
    const endYear = startYear + 9;
    
    if (result.mediaType === "movie") {
      result.tmdbParams["primary_release_date.gte"] = `${startYear}-01-01`;
      result.tmdbParams["primary_release_date.lte"] = `${endYear}-12-31`;
    } else {
      result.tmdbParams["first_air_date.gte"] = `${startYear}-01-01`;
      result.tmdbParams["first_air_date.lte"] = `${endYear}-12-31`;
    }
  }

  // =========================================================================
  // 12. LANGUAGE DETECTION
  // =========================================================================
  for (const [word, code] of Object.entries(LANGUAGE_MAP)) {
    if (lowerQ.includes(word)) {
      result.tmdbParams.with_original_language = code;
      break;
    }
  }

  // =========================================================================
  // 13. SORTING LOGIC
  // =========================================================================
  if (!result.tmdbParams.sort_by) {
    if (lowerQ.match(/best|top|highest rated|rating|imdb|award|oscar|academy|acclaimed/)) {
      result.tmdbParams.sort_by = "vote_average.desc";
      if (!result.tmdbParams["vote_count.gte"]) {
        result.tmdbParams["vote_count.gte"] = 100;
      }
    } else if (lowerQ.match(/new|latest|recent/)) {
      if (result.mediaType === "tv") {
        result.tmdbParams.sort_by = "first_air_date.desc";
      } else {
        result.tmdbParams.sort_by = "release_date.desc";
      }
    } else {
      result.tmdbParams.sort_by = "popularity.desc";
    }
  }

  return result;
};

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

// Check if a word is a common adjective that shouldn't be treated as a person name
const isCommonAdjective = (word) => {
  const commonWords = [
    "top", "best", "new", "horror", "scifi", "sci-fi", "action", 
    "comedy", "romance", "romantic", "thriller", "drama", "animated", 
    "animation", "fantasy", "family", "korean", "japanese", "french", 
    "spanish", "hindi", "great", "good", "classic", "old", "recent"
  ];
  return commonWords.includes(word);
};

// Apply negative filtering to genres
export const applyNegativeFilters = (parsedResult) => {
  if (parsedResult.negativeKeywords.length === 0) return parsedResult;
  
  const genreMapToUse = parsedResult.mediaType === "tv" ? TV_GENRE_KEYWORDS : GENRE_KEYWORDS;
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
