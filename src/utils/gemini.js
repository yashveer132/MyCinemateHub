import { GoogleGenerativeAI } from "@google/generative-ai";

const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

let geminiAvailable = true;
let lastErrorTime = 0;
const ERROR_COOLDOWN = 60000;

if (!GEMINI_API_KEY) {
  console.warn(
    "⚠️ VITE_GEMINI_API_KEY not found - AI features will be limited",
  );
  geminiAvailable = false;
}

const genAI = GEMINI_API_KEY ? new GoogleGenerativeAI(GEMINI_API_KEY) : null;
const inFlightSpelling = new Map();
const inFlightTimeline = new Map();

export const GENRE_MAP = {
  action: 28,
  adventure: 12,
  animation: 16,
  comedy: 35,
  crime: 80,
  documentary: 99,
  drama: 18,
  family: 10751,
  fantasy: 14,
  history: 36,
  horror: 27,
  music: 10402,
  mystery: 9648,
  romance: 10749,
  "science fiction": 878,
  "sci-fi": 878,
  scifi: 878,
  "tv movie": 10770,
  thriller: 53,
  war: 10752,
  western: 37,
};

const cleanJsonResponse = (text) => {
  const jsonMatch = text.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
  return jsonMatch ? jsonMatch[0] : text;
};

const correctSpelling = async (query) => {
  if (!query) return query;
  const trimmed = query.trim();
  if (trimmed.length < 3) return query;

  const normalizedKey = trimmed.toLowerCase();
  const cacheKey = `cinemate_spelling_${normalizedKey}`;
  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      return cached;
    }
  } catch (e) {
    console.warn("Error reading spelling cache:", e);
  }

  if (
    !geminiAvailable ||
    !genAI ||
    Date.now() - lastErrorTime < ERROR_COOLDOWN
  ) {
    return query;
  }

  if (inFlightSpelling.has(normalizedKey)) {
    return inFlightSpelling.get(normalizedKey);
  }

  const model = genAI.getGenerativeModel({
    model: "models/gemini-3.5-flash-lite",
    generationConfig: {
      maxOutputTokens: 40,
      temperature: 0,
    },
    safetySettings: [
      {
        category: "HARM_CATEGORY_HARASSMENT",
        threshold: "BLOCK_NONE",
      },
      {
        category: "HARM_CATEGORY_HATE_SPEECH",
        threshold: "BLOCK_NONE",
      },
      {
        category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
        threshold: "BLOCK_NONE",
      },
      {
        category: "HARM_CATEGORY_DANGEROUS_CONTENT",
        threshold: "BLOCK_NONE",
      },
    ],
  });

  const prompt = `Correct any spelling, typo, or grammar mistakes in this movie/TV/person search query: "${trimmed}". If already valid, return it unchanged. Output only the corrected query text without quotes.`;

  const promise = (async () => {
    try {
      const result = await model.generateContent(prompt);
      const response = await result.response;
      const corrected = response
        .text()
        .trim()
        .replace(/^["']|["']$/g, "");
      const finalResult = corrected || trimmed;

      try {
        localStorage.setItem(cacheKey, finalResult);
      } catch (e) { }

      return finalResult;
    } catch (error) {
      lastErrorTime = Date.now();
      if (
        !error?.message?.includes("API key") &&
        error?.status !== 403 &&
        error?.status !== 400
      ) {
        console.error("AI Spelling correction error:", error);
      }
      if (
        error?.message?.includes("API key") ||
        error?.status === 403 ||
        error?.status === 400
      ) {
        geminiAvailable = false;
      }
      return query;
    } finally {
      inFlightSpelling.delete(normalizedKey);
    }
  })();

  inFlightSpelling.set(normalizedKey, promise);
  return promise;
};

const convertToTMDBParams = (geminiResponse) => {
  const genreIds = (geminiResponse.genres || [])
    .map((genre) => GENRE_MAP[genre.toLowerCase()])
    .filter((id) => id);

  const isTv = geminiResponse.mediaType === "tv";
  const params = {
    sort_by:
      geminiResponse.sort === "rating"
        ? "vote_average.desc"
        : geminiResponse.sort === "date"
          ? isTv
            ? "first_air_date.desc"
            : "primary_release_date.desc"
          : "popularity.desc",
  };

  if (genreIds.length > 0) {
    params.with_genres = genreIds.join("|");
  }

  if (geminiResponse.sort === "rating") {
    params["vote_count.gte"] = 150;
  }

  if (geminiResponse.year?.start && geminiResponse.year?.end) {
    if (isTv) {
      params["first_air_date.gte"] = `${geminiResponse.year.start}-01-01`;
      params["first_air_date.lte"] = `${geminiResponse.year.end}-12-31`;
    } else {
      params["primary_release_date.gte"] = `${geminiResponse.year.start}-01-01`;
      params["primary_release_date.lte"] = `${geminiResponse.year.end}-12-31`;
    }
  }

  if (!isTv) {
    if (geminiResponse.maxRuntime) {
      params["with_runtime.lte"] = geminiResponse.maxRuntime;
    }
    if (geminiResponse.minRuntime) {
      params["with_runtime.gte"] = geminiResponse.minRuntime;
    }
  }

  return params;
};

const extractSearchParams = async (query) => {
  if (!geminiAvailable || !genAI) {
    throw new Error("VITE_GEMINI_API_KEY not configured");
  }

  const now = Date.now();
  if (now - lastErrorTime < ERROR_COOLDOWN) {
    throw new Error("AI temporarily unavailable due to recent errors");
  }

  const model = genAI.getGenerativeModel({
    model: "models/gemini-3.5-flash-lite",
    safetySettings: [
      {
        category: "HARM_CATEGORY_HARASSMENT",
        threshold: "BLOCK_NONE",
      },
    ],
  });

  const prompt = `
    Analyze this movie/TV search query (fix any typos mentally): "${query}"
    Return a JSON object with these exact fields:
    {
      "mediaType": either "movie" or "tv" or "all",
      "year": null or {"start": YYYY, "end": YYYY},
      "genres": array of genre names from [action, adventure, animation, comedy, crime, documentary, drama, family, fantasy, history, horror, music, mystery, romance, science fiction, thriller, war, western],
      "sort": either "popularity", "rating", or "date",
      "keywords": array of relevant search terms,
      "maxRuntime": null or integer minutes if user wants short/shorter movies (e.g. 105),
      "minRuntime": null or integer minutes if user wants long/epic movies (e.g. 140),
      "isSimilarity": true if the query is asking for similar movies/TV shows (e.g., "like", "similar to"),
      "similarTitles": array of clean titles mentioned after "like" or "similar to" without modifiers (empty if not similarity),
      "person": full name of the person (director, actor, etc.) if the query is about their movies/TV shows or null,
      "role": "director", "actor", or "producer" if person is set
    }
    
    For example: "action movies from 2020" would return:
    {
      "mediaType": "movie",
      "year": {"start": 2020, "end": 2020},
      "genres": ["action"],
      "sort": "popularity",
      "keywords": ["action", "2020"],
      "isSimilarity": false,
      "similarTitles": [],
      "person": null
    }
    
    For "shows like money heist" would return:
    {
      "mediaType": "tv",
      "year": null,
      "genres": ["crime", "thriller"],
      "sort": "popularity",
      "keywords": ["heist", "crime", "thriller"],
      "isSimilarity": true,
      "similarTitles": ["Money Heist"],
      "person": null
    }
    
    For "Christopher Nolan top movies" would return:
    {
      "mediaType": "movie",
      "year": null,
      "genres": [],
      "sort": "rating",
      "keywords": ["sci-fi", "thriller"],
      "isSimilarity": false,
      "similarTitles": [],
      "person": "Christopher Nolan",
      "role": "director"
    }
    
    For "movies starring Leonardo DiCaprio" would return:
    {
      "mediaType": "movie",
      "year": null,
      "genres": [],
      "sort": "popularity",
      "keywords": ["drama"],
      "isSimilarity": false,
      "similarTitles": [],
      "person": "Leonardo DiCaprio",
      "role": "actor"
    }`;

  try {
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const cleanedResponse = cleanJsonResponse(response.text());
    const parsedResponse = JSON.parse(cleanedResponse);

    if (
      !parsedResponse ||
      !parsedResponse.mediaType ||
      !parsedResponse.genres
    ) {
      throw new Error("Invalid response structure");
    }

    const tmdbParams = convertToTMDBParams(parsedResponse);

    return {
      aiParams: parsedResponse,
      tmdbParams: tmdbParams,
    };
  } catch (error) {
    lastErrorTime = now;
    if (
      !error?.message?.includes("API key") &&
      error?.status !== 403 &&
      error?.status !== 400
    ) {
      console.error("AI extraction error:", error);
    }
    if (
      error?.message?.includes("API key") ||
      error?.status === 403 ||
      error?.status === 400
    ) {
      geminiAvailable = false;
    }

    return {
      aiParams: {
        mediaType: "all",
        genres: [],
        sort: "popularity",
        keywords: [query],
        isSimilarity: false,
        similarTitles: [],
        person: null,
        role: null,
      },
      tmdbParams: {
        query: query,
        sort_by: "popularity.desc",
      },
      fallback: true,
    };
  }
};

const generateActorTimeline = async (actorName, biography, credits) => {
  if (
    !geminiAvailable ||
    !genAI ||
    Date.now() - lastErrorTime < ERROR_COOLDOWN
  ) {
    return null;
  }

  const cacheKeyName = (actorName || "").trim().toLowerCase();
  if (inFlightTimeline.has(cacheKeyName)) {
    return inFlightTimeline.get(cacheKeyName);
  }

  const model = genAI.getGenerativeModel({
    model: "models/gemini-3.5-flash-lite",
    safetySettings: [
      {
        category: "HARM_CATEGORY_HARASSMENT",
        threshold: "BLOCK_NONE",
      },
    ],
  });

  const allRaw = [
    ...(credits?.cast || []).map((c) => ({ ...c, _role: c.character ? `as ${c.character}` : "Actor" })),
    ...(credits?.crew || []).map((c) => ({ ...c, _role: c.job || "Crew" })),
  ];

  const dedupedAll = [];
  const seenAll = new Set();
  allRaw.forEach((item) => {
    const key = `${item.media_type || "movie"}_${item.id}`;
    if (!seenAll.has(key)) {
      seenAll.add(key);
      dedupedAll.push(item);
    }
  });

  const datedAll = dedupedAll
    .filter((item) => item.release_date || item.first_air_date)
    .sort((a, b) => {
      const dateA = new Date(a.release_date || a.first_air_date);
      const dateB = new Date(b.release_date || b.first_air_date);
      return dateA - dateB;
    });

  const earliestItems = datedAll.slice(0, 4);
  const recentItems = datedAll.slice(-8);
  const popularItems = [...dedupedAll]
    .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
    .slice(0, 20);

  const combinedCredits = [];
  const seenIds = new Set();
  [...earliestItems, ...popularItems, ...recentItems].forEach((item) => {
    const key = `${item.media_type || "movie"}_${item.id}`;
    if (!seenIds.has(key)) {
      seenIds.add(key);
      combinedCredits.push(item);
    }
  });

  const validCreditsByLink = new Map();
  const creditsSummary = {
    credits: combinedCredits.map((c) => {
      const mt = c.media_type || "movie";
      const dateStr = c.release_date || c.first_air_date;
      const year = dateStr ? new Date(dateStr).getFullYear() : null;
      const link = `/${mt}/${c.id}`;
      if (year && !isNaN(year)) {
        validCreditsByLink.set(link, { year, title: c.title || c.name });
      }
      return {
        title: c.title || c.name,
        media_type: mt,
        year,
        role: c._role,
        popularity: c.popularity,
        id: c.id,
      };
    }),
  };

  const prompt = `
Generate a concise, accurate career timeline for "${actorName}" using ONLY the biography and Credits Summary below.
Create 10-15 key milestones covering debut, breakthroughs, peak hits, critical acclaim, awards (if mentioned in biography), behind-the-scenes/directing transitions, and latest releases.

STRICT ACCURACY RULES:
1. ONLY cite titles, IDs, and release years from Credits Summary (or explicit facts in Biography). Never invent years or movies.
2. For "movie" or "tv" types, "link" MUST be "/movie/{id}" or "/tv/{id}" from Credits Summary, and "year" MUST match that credit's exact "year".
3. For non-credit milestones (e.g. "award"), set "link": null.

Biography: "${biography || "No biography available"}"
Credits Summary: ${JSON.stringify(creditsSummary)}

Return ONLY a JSON array:
[{"year": 1997, "title": "...", "description": "...", "type": "movie|tv|award|milestone|peak|low_point|achievement|comeback", "link": "/movie/597"}]
`;

  const promise = (async () => {
    try {
      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text().trim();
      const cleanedResponse = cleanJsonResponse(text);

      let parsedResponse;
      try {
        parsedResponse = JSON.parse(cleanedResponse);
      } catch (parseError) {
        const jsonStart = text.indexOf("[");
        const jsonEnd = text.lastIndexOf("]") + 1;
        if (jsonStart !== -1 && jsonEnd > jsonStart) {
          parsedResponse = JSON.parse(text.substring(jsonStart, jsonEnd));
        } else {
          throw parseError;
        }
      }

      if (!Array.isArray(parsedResponse)) {
        throw new Error("Invalid response structure");
      }

      const verified = parsedResponse
        .map((m) => {
          const item = { ...m };
          if (item.link && validCreditsByLink.has(item.link)) {
            item.year = validCreditsByLink.get(item.link).year;
          } else if (item.link) {
            item.link = null;
          }
          return item;
        })
        .filter((m) => m.year && m.title)
        .sort((a, b) => Number(a.year) - Number(b.year));

      return {
        id: Date.now(),
        milestones: verified,
      };
    } catch (error) {
      lastErrorTime = Date.now();
      if (
        !error?.message?.includes("API key") &&
        error?.status !== 403 &&
        error?.status !== 400
      ) {
        console.error("Error generating actor timeline:", error);
      }
      if (
        error?.message?.includes("API key") ||
        error?.status === 403 ||
        error?.status === 400
      ) {
        geminiAvailable = false;
      }
      return null;
    } finally {
      inFlightTimeline.delete(cacheKeyName);
    }
  })();

  inFlightTimeline.set(cacheKeyName, promise);
  return promise;
};

const generateUserInsights = async (summary) => {
  if (
    !geminiAvailable ||
    !genAI ||
    Date.now() - lastErrorTime < ERROR_COOLDOWN
  ) {
    return null;
  }

  const model = genAI.getGenerativeModel({
    model: "models/gemini-3.5-flash-lite",
    generationConfig: {
      responseMimeType: "application/json",
      maxOutputTokens: 550,
      temperature: 0.3,
    },
    safetySettings: [
      { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
    ],
  });

  const prompt = `You are a sharp, perceptive film & TV taste analyst writing directly to the user ("you"). Using ONLY the structured user data below, craft a genuinely personal taste profile. Do NOT invent titles, people, or facts.

INPUT:
${JSON.stringify({
    counts: summary.counts,
    mediaSplit: summary.mediaSplit,
    averageRating: summary.averageRating,
    topGenres: summary.topGenresByName,
    topEras: summary.topEras,
    favorites: summary.favoritesSample,
    watched: summary.watchedSample,
    watchLater: summary.watchLaterSample,
  })}

Guidelines for "summary" (2-3 crisp sentences):
- Reference 2-3 specific titles from their favorites or watched list to anchor the insight in their actual taste.
- Identify concrete patterns: recurring themes, tone, preferred eras/decades, or any contrast between their favorites and watchLater queue.
- Only mention disliking/rejecting a title if "userRating" is explicitly <= 2; never treat a low or missing "tmdbRating" as the user's personal opinion.
- Avoid generic filler phrases like "You have a strong cinematic focus", "leaning heavily into", or just repeating genre/rating stats verbatim.

Return valid JSON matching this schema:
{
  "summary": string,
  "tasteProfile": {
    "vibe": string[],
    "pace": "slow-burn" | "balanced" | "fast-paced",
    "prefersSeries": boolean,
    "rewatchTendency": "low" | "medium" | "high"
  },
  "topGenres": string[],
  "creatorLeanings": { "directors": string[], "actors": string[] }
}`;

  try {
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const cleaned = cleanJsonResponse(response.text().trim());
    const parsed = JSON.parse(cleaned);

    const insights = {
      summary: parsed.summary || "",
      tasteProfile: parsed.tasteProfile || {
        vibe: [],
        pace: "balanced",
        prefersSeries: false,
        rewatchTendency: "medium",
      },
      topGenres: Array.isArray(parsed.topGenres) ? parsed.topGenres : [],
      creatorLeanings: parsed.creatorLeanings || { directors: [], actors: [] },
    };

    return insights;
  } catch (error) {
    lastErrorTime = Date.now();
    if (
      !error?.message?.includes("API key") &&
      error?.status !== 403 &&
      error?.status !== 400
    ) {
      console.error("Error generating user insights:", error);
    }
    if (
      error?.message?.includes("API key") ||
      error?.status === 403 ||
      error?.status === 400
    ) {
      geminiAvailable = false;
    }
    return null;
  }
};

export {
  extractSearchParams,
  correctSpelling,
  generateActorTimeline,
  generateUserInsights,
};
