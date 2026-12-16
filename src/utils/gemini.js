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

  const prompt = `Correct any spelling mistakes in this movie/TV search query: "${trimmed}". If already valid, return it unchanged. Output only the query text.`;

  const promise = (async () => {
    try {
      const result = await model.generateContent(prompt);
      const response = await result.response;
      const corrected = response.text().trim();
      const finalResult = corrected || trimmed;

      try {
        localStorage.setItem(cacheKey, finalResult);
      } catch (e) {}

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
  if (!geminiAvailable || !genAI) {
    return null;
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

  const sortedCast = [...(credits?.cast || [])].sort(
    (a, b) => (b.popularity || 0) - (a.popularity || 0),
  );

  const popularItems = sortedCast.slice(0, 25);

  const recentItems = [...(credits?.cast || [])]
    .filter((item) => item.release_date || item.first_air_date)
    .sort((a, b) => {
      const dateA = new Date(a.release_date || a.first_air_date);
      const dateB = new Date(b.release_date || b.first_air_date);
      return dateB - dateA;
    })
    .slice(0, 10);

  const combinedCredits = [];
  const seenIds = new Set();
  [...popularItems, ...recentItems].forEach((item) => {
    const key = `${item.media_type || "movie"}_${item.id}`;
    if (!seenIds.has(key)) {
      seenIds.add(key);
      combinedCredits.push(item);
    }
  });

  const creditsSummary = {
    credits: combinedCredits.map((c) => ({
      title: c.title || c.name,
      media_type: c.media_type || "movie",
      year:
        c.release_date || c.first_air_date
          ? new Date(c.release_date || c.first_air_date).getFullYear()
          : null,
      character: c.character,
      popularity: c.popularity,
      id: c.id,
    })),
  };

  const prompt = `
Generate a comprehensive, detailed career timeline for the actor "${actorName}".
Use the provided biography and credits to create 15-20 key milestones.
Include a mix of positive and negative moments, achievements, peaks, lows, and significant career events like debut roles, major breakthroughs, awards, genre shifts, collaborations, box office successes/failures, critical acclaim, controversies, comebacks, and recent works.
Ensure to include milestones from the most recent years available in the credits, prioritizing the latest developments up to 2025/2026 if data is available.

CRITICAL INSTRUCTIONS FOR 100% DATA ACCURACY:
1. ONLY reference releases and years that are explicitly listed in the Credits Summary. Do NOT hallucinate release years or movie associations.
2. For "movie" or "tv" types, you MUST provide the link as "/movie/{id}" or "/tv/{id}" using the EXACT "id" and "media_type" from the Credits Summary.
3. Every milestone year MUST match the year of the movie/tv show in the credits or biography exactly.

Biography: "${biography || "No biography available"}"
Credits Summary: ${JSON.stringify(creditsSummary)}

Return ONLY a JSON array of objects with this exact structure, no additional text:
[
  {
    "year": 1990,
    "title": "Debut in Titanic",
    "description": "First major role as Jack Dawson in Titanic, which became a blockbuster.",
    "type": "movie",
    "link": "/movie/597"
  },
  {
    "year": 2016,
    "title": "Oscar Win for Revenant",
    "description": "Won Academy Award for Best Actor for The Revenant.",
    "type": "award",
    "link": null
  },
  {
    "year": 2000,
    "title": "Box Office Peak with Gladiator",
    "description": "Starred in Gladiator, which grossed over $460 million worldwide.",
    "type": "peak",
    "link": "/movie/98"
  },
  {
    "year": 1995,
    "title": "Critical Low with Cutthroat Island",
    "description": "Starred in Cutthroat Island, which was a major box office flop.",
    "type": "low_point",
    "link": "/movie/1408"
  }
]

Types: "movie", "tv", "award", "milestone", "peak", "low_point", "achievement", "controversy", "comeback".
For "movie" or "tv" types, provide the link as "/movie/{id}" or "/tv/{id}" using the ID from credits. For other types, use null.
Ensure years are accurate based on credits. Prioritize including recent milestones from the latest years, ensuring coverage up to the most current data available.
Sort chronologically by year.
Generate unique, relevant milestones covering the full career spectrum, with emphasis on recent developments. Include both highs and lows for a complete picture.
Return only the JSON array, nothing else.
`;

  try {
    const result = await model.generateContent(prompt);
    const response = await result.response;
    let text = response.text().trim();

    const cleanedResponse = cleanJsonResponse(text);

    let parsedResponse;
    try {
      parsedResponse = JSON.parse(cleanedResponse);
    } catch (parseError) {
      const jsonStart = text.indexOf("[");
      const jsonEnd = text.lastIndexOf("]") + 1;
      if (jsonStart !== -1 && jsonEnd > jsonStart) {
        const jsonText = text.substring(jsonStart, jsonEnd);
        parsedResponse = JSON.parse(jsonText);
      } else {
        throw parseError;
      }
    }

    if (!Array.isArray(parsedResponse)) {
      throw new Error("Invalid response structure");
    }

    parsedResponse.sort((a, b) => (a.year || 0) - (b.year || 0));

    return {
      id: Date.now(),
      milestones: parsedResponse,
    };
  } catch (error) {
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
  }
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

  const prompt = `You are a movie and TV taste analyst. Using ONLY the structured user data below, produce concise, accurate taste insights in second person ("you"). Do not invent titles or facts.

INPUT:
${JSON.stringify({
  counts: summary.counts,
  mediaSplit: summary.mediaSplit,
  averageRating: summary.averageRating,
  topGenres: summary.topGenresByName,
  favorites: summary.favoritesSample,
  watched: summary.watchedSample,
  watchLater: summary.watchLaterSample,
})}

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
  "suggestedKeywords": string[],
  "creatorLeanings": { "directors": string[], "actors": string[] },
  "diversity": { "genreSpread": "narrow" | "mixed" | "broad", "risk": "safe" | "experimental" }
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
      suggestedKeywords: Array.isArray(parsed.suggestedKeywords)
        ? parsed.suggestedKeywords
        : [],
      creatorLeanings: parsed.creatorLeanings || { directors: [], actors: [] },
      diversity: parsed.diversity || { genreSpread: "mixed", risk: "safe" },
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
