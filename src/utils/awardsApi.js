import axios from "axios";
import dayjs from "dayjs";

const WIKIDATA_SPARQL_API = "https://query.wikidata.org/sparql";

const UNRELEASED_STATUSES = new Set([
  "rumored",
  "planned",
  "in production",
  "post production",
]);

const isUnreleasedTitle = (releaseDate, status) => {
  if (status && UNRELEASED_STATUSES.has(status.toLowerCase())) {
    return true;
  }
  if (releaseDate && dayjs(releaseDate).isValid()) {
    return dayjs(releaseDate).isAfter(dayjs(), "day");
  }
  return false;
};

const normalizeTitle = (title) => {
  if (!title) return "";
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
};

const extractSequelNumber = (normTitle) => {
  const wordToNum = {
    one: "1", i: "1",
    two: "2", ii: "2",
    three: "3", iii: "3",
    four: "4", iv: "4",
    five: "5", v: "5",
    six: "6", vi: "6",
  };
  const partMatch = normTitle.match(
    /\b(?:part|chapter|vol|volume)\s+(\d+|one|two|three|four|five|six|i|ii|iii|iv|v|vi)\b/,
  );
  if (partMatch) {
    return wordToNum[partMatch[1]] || partMatch[1];
  }
  const trailingMatch = normTitle.match(/\b(\d+|ii|iii|iv|v|vi)$/);
  if (trailingMatch) {
    return wordToNum[trailingMatch[1]] || trailingMatch[1];
  }
  return null;
};

const titlesMatchStrict = (actualTitle, expectedTitle) => {
  if (!actualTitle || !expectedTitle) return true;
  const norm1 = normalizeTitle(actualTitle);
  const norm2 = normalizeTitle(expectedTitle);
  if (!norm1 || !norm2) return true;
  if (norm1 === norm2) return true;

  const seq1 = extractSequelNumber(norm1);
  const seq2 = extractSequelNumber(norm2);
  if (seq1 !== seq2) return false;

  const words1 = norm1.split(" ");
  const words2 = norm2.split(" ");
  const commonWords = words1.filter((w) => words2.includes(w));
  const overlapRatio =
    commonWords.length / Math.max(words1.length, words2.length);
  return overlapRatio >= 0.7;
};

const classifyAwardType = (label) => {
  const lower = (label || "").toLowerCase();
  if (lower.includes("academy award") || lower.includes("oscar")) return "Oscar";
  if (lower.includes("golden globe")) return "Golden Globe";
  if (lower.includes("bafta") || lower.includes("british academy")) return "BAFTA";
  if (lower.includes("emmy")) return "Emmy";
  return "Other";
};

const TYPE_PRIORITY = {
  Oscar: 1,
  "Golden Globe": 2,
  BAFTA: 3,
  Emmy: 4,
  Other: 5,
};

const splitAwardAndCategory = (label) => {
  const forIdx = label.indexOf(" for ");
  if (forIdx > 0) {
    return {
      award: label.slice(0, forIdx).trim(),
      category: label.slice(forIdx + 5).trim(),
    };
  }
  return {
    award: label,
    category: "Award",
  };
};

export const fetchAwardsFromWikidata = async ({
  tmdbId,
  imdbId,
  mediaType = "movie",
  title = null,
  year = null,
}) => {
  const filters = [];
  if (tmdbId) {
    const prop = mediaType === "tv" ? "P4983" : "P4947";
    filters.push(`?film wdt:${prop} "${String(tmdbId).replace(/"/g, "")}".`);
  }
  if (imdbId && /^tt\d+$/.test(imdbId)) {
    filters.push(`?film wdt:P345 "${imdbId}".`);
  }

  if (filters.length === 0) return [];

  const unionClause =
    filters.length === 1
      ? filters[0]
      : filters.map((f) => `{ ${f} }`).join(" UNION ");

  const sparql = `
    SELECT DISTINCT ?filmLabel ?pubDate ?filmImdbId ?awardLabel ?result ?pointInTime WHERE {
      ${unionClause}
      OPTIONAL { ?film wdt:P577 ?pubDate. }
      OPTIONAL { ?film wdt:P345 ?filmImdbId. }
      {
        ?film p:P166 ?stmt.
        ?stmt ps:P166 ?award.
        BIND("Won" AS ?result)
        OPTIONAL { ?stmt pq:P585 ?pointInTime. }
      }
      UNION
      {
        ?film p:P1411 ?stmt.
        ?stmt ps:P1411 ?award.
        BIND("Nominated" AS ?result)
        OPTIONAL { ?stmt pq:P585 ?pointInTime. }
      }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
    }
    LIMIT 100
  `;

  try {
    const response = await axios.get(WIKIDATA_SPARQL_API, {
      params: { format: "json", query: sparql },
      timeout: 7000,
    });

    const bindings = response.data?.results?.bindings || [];
    const seen = new Set();
    const awards = [];

    bindings.forEach((row) => {
      const rawLabel = row.awardLabel?.value;
      const result = row.result?.value;
      if (!rawLabel || /^Q\d+$/.test(rawLabel) || !result) return;

      const filmImdbId = row.filmImdbId?.value;
      if (imdbId && filmImdbId && filmImdbId !== imdbId) return;

      const filmLabel = row.filmLabel?.value;
      if (title && filmLabel && !/^Q\d+$/.test(filmLabel)) {
        if (!titlesMatchStrict(filmLabel, title)) return;
      }

      const pubDateVal = row.pubDate?.value;
      if (year && pubDateVal) {
        const pubYear = new Date(pubDateVal).getUTCFullYear();
        if (!Number.isNaN(pubYear) && Math.abs(pubYear - year) > 2) return;
      }

      const dateVal = row.pointInTime?.value;
      const awardYear = dateVal ? new Date(dateVal).getUTCFullYear() : null;
      const validYear = awardYear && !Number.isNaN(awardYear) ? awardYear : "";

      if (year && validYear && validYear < year) return;

      const sig = `${rawLabel.toLowerCase()}_${result}_${validYear}`;
      if (seen.has(sig)) return;
      seen.add(sig);

      const { award, category } = splitAwardAndCategory(rawLabel);
      const type = classifyAwardType(rawLabel);

      awards.push({
        award,
        category,
        result,
        count: 1,
        year: validYear,
        source: "Wikidata",
        type,
      });
    });

    awards.sort((a, b) => {
      const pA = TYPE_PRIORITY[a.type] || 99;
      const pB = TYPE_PRIORITY[b.type] || 99;
      if (pA !== pB) return pA - pB;
      if (a.result !== b.result) return a.result === "Won" ? -1 : 1;
      return (b.year || 0) - (a.year || 0);
    });

    return awards;
  } catch (error) {
    console.warn("[AWARDS API] Wikidata fetch error:", error.message);
    return [];
  }
};

const parseOMDbAwards = (awardsString, year) => {
  if (!awardsString || awardsString === "N/A") {
    return { awards: [], totalWins: 0, totalNominations: 0, raw: null };
  }

  const awards = [];

  const oscarWonMatch = awardsString.match(/Won (\d+) Oscar[s]?/i);
  if (oscarWonMatch) {
    const count = parseInt(oscarWonMatch[1], 10);
    awards.push({
      award: "Academy Award",
      category: `${count} Oscar ${count === 1 ? "Win" : "Wins"}`,
      result: "Won",
      count,
      year: year || "",
      source: "OMDb",
      type: "Oscar",
    });
  }

  const oscarNomMatch = awardsString.match(/Nominated for (\d+) Oscar[s]?/i);
  if (oscarNomMatch) {
    const count = parseInt(oscarNomMatch[1], 10);
    awards.push({
      award: "Academy Award",
      category: `${count} Oscar ${count === 1 ? "Nomination" : "Nominations"}`,
      result: "Nominated",
      count,
      year: year || "",
      source: "OMDb",
      type: "Oscar",
    });
  }

  const goldenGlobeMatch = awardsString.match(/Won (\d+) Golden Globe[s]?/i);
  if (goldenGlobeMatch) {
    const count = parseInt(goldenGlobeMatch[1], 10);
    awards.push({
      award: "Golden Globe",
      category: `${count} ${count === 1 ? "Win" : "Wins"}`,
      result: "Won",
      count,
      year: year || "",
      source: "OMDb",
      type: "Golden Globe",
    });
  }

  const goldenGlobeNomMatch = awardsString.match(
    /Nominated for (\d+) Golden Globe[s]?/i,
  );
  if (goldenGlobeNomMatch) {
    const count = parseInt(goldenGlobeNomMatch[1], 10);
    awards.push({
      award: "Golden Globe",
      category: `${count} ${count === 1 ? "Nomination" : "Nominations"}`,
      result: "Nominated",
      count,
      year: year || "",
      source: "OMDb",
      type: "Golden Globe",
    });
  }

  const baftaMatch = awardsString.match(/Won (\d+) BAFTA[s]?/i);
  if (baftaMatch) {
    const count = parseInt(baftaMatch[1], 10);
    awards.push({
      award: "BAFTA Award",
      category: `${count} ${count === 1 ? "Win" : "Wins"}`,
      result: "Won",
      count,
      year: year || "",
      source: "OMDb",
      type: "BAFTA",
    });
  }

  const baftaNomMatch = awardsString.match(/Nominated for (\d+) BAFTA[s]?/i);
  if (baftaNomMatch) {
    const count = parseInt(baftaNomMatch[1], 10);
    awards.push({
      award: "BAFTA Award",
      category: `${count} ${count === 1 ? "Nomination" : "Nominations"}`,
      result: "Nominated",
      count,
      year: year || "",
      source: "OMDb",
      type: "BAFTA",
    });
  }

  const emmyMatch = awardsString.match(/Won (\d+) Primetime Emmy[s]?/i);
  if (emmyMatch) {
    const count = parseInt(emmyMatch[1], 10);
    awards.push({
      award: "Primetime Emmy",
      category: `${count} ${count === 1 ? "Win" : "Wins"}`,
      result: "Won",
      count,
      year: year || "",
      source: "OMDb",
      type: "Emmy",
    });
  }

  const emmyNomMatch = awardsString.match(
    /Nominated for (\d+) Primetime Emmy[s]?/i,
  );
  if (emmyNomMatch) {
    const count = parseInt(emmyNomMatch[1], 10);
    awards.push({
      award: "Primetime Emmy",
      category: `${count} ${count === 1 ? "Nomination" : "Nominations"}`,
      result: "Nominated",
      count,
      year: year || "",
      source: "OMDb",
      type: "Emmy",
    });
  }

  const totalWinsMatch = awardsString.match(/(\d+)\s+wins?/i);
  const totalNomsMatch = awardsString.match(/(\d+)\s+nominations?/i);

  const totalWins = totalWinsMatch ? parseInt(totalWinsMatch[1], 10) : 0;
  const totalNominations = totalNomsMatch
    ? parseInt(totalNomsMatch[1], 10)
    : 0;

  if (awards.length === 0 && (totalWins > 0 || totalNominations > 0)) {
    if (totalWins > 0) {
      awards.push({
        award: "Festivals & Critics Awards",
        category: `${totalWins} Total ${totalWins === 1 ? "Win" : "Wins"}`,
        result: "Won",
        count: totalWins,
        year: year || "",
        source: "OMDb",
        type: "Other",
      });
    }
    if (totalNominations > 0) {
      awards.push({
        award: "Festivals & Critics Awards",
        category: `${totalNominations} Total ${totalNominations === 1 ? "Nomination" : "Nominations"}`,
        result: "Nominated",
        count: totalNominations,
        year: year || "",
        source: "OMDb",
        type: "Other",
      });
    }
  }

  return {
    awards,
    totalWins,
    totalNominations,
    raw: awardsString,
  };
};

export const fetchAwardsFromOMDb = async (
  title,
  year,
  mediaType = "movie",
  imdbId = null,
) => {
  try {
    const OMDB_API_KEY = (import.meta.env.VITE_OMDB_API_KEY || "")
      .split(",")[0]
      ?.trim();
    if (!OMDB_API_KEY) {
      return { awards: [], totalWins: 0, totalNominations: 0, raw: null };
    }

    const baseUrl = import.meta.env.DEV
      ? "/api/omdb"
      : "https://www.omdbapi.com/";

    const params = { apikey: OMDB_API_KEY };
    if (imdbId && /^tt\d+$/.test(imdbId)) {
      params.i = imdbId;
    } else if (title) {
      params.t = title;
      if (year) params.y = year;
      params.type = mediaType === "tv" ? "series" : "movie";
    } else {
      return { awards: [], totalWins: 0, totalNominations: 0, raw: null };
    }

    const response = await axios.get(baseUrl, { params, timeout: 5000 });
    const data = response.data;

    if (data?.Response === "True" && data?.Awards) {
      if (imdbId && data.imdbID && data.imdbID !== imdbId) {
        return { awards: [], totalWins: 0, totalNominations: 0, raw: null };
      }

      const expectedOmdbType = mediaType === "tv" ? "series" : "movie";
      if (data.Type && data.Type !== expectedOmdbType) {
        return { awards: [], totalWins: 0, totalNominations: 0, raw: null };
      }

      if (title && data.Title && !titlesMatchStrict(data.Title, title)) {
        return { awards: [], totalWins: 0, totalNominations: 0, raw: null };
      }

      if (year && data.Year) {
        const omdbYear = parseInt(String(data.Year).slice(0, 4), 10);
        if (!Number.isNaN(omdbYear) && Math.abs(omdbYear - year) > 1) {
          return { awards: [], totalWins: 0, totalNominations: 0, raw: null };
        }
      }

      return {
        ...parseOMDbAwards(data.Awards, year),
        imdbId: data.imdbID || imdbId || null,
      };
    }

    return { awards: [], totalWins: 0, totalNominations: 0, raw: null };
  } catch (error) {
    console.warn("[AWARDS API] OMDb fetch error:", error.message);
    return { awards: [], totalWins: 0, totalNominations: 0, raw: null };
  }
};

export const fetchAllAwards = async ({
  title,
  year,
  mediaType = "movie",
  tmdbId = null,
  imdbId = null,
  releaseDate = null,
  status = null,
} = {}) => {
  if (isUnreleasedTitle(releaseDate, status)) {
    return {
      awards: [],
      summary: null,
      unreleased: true,
      source: null,
    };
  }

  const [omdbResult, wikidataAwards] = await Promise.all([
    fetchAwardsFromOMDb(title, year, mediaType, imdbId),
    fetchAwardsFromWikidata({ tmdbId, imdbId, mediaType, title, year }),
  ]);

  const safeWikidata = Array.isArray(wikidataAwards) ? wikidataAwards : [];
  const safeOmdbAwards = Array.isArray(omdbResult?.awards) ? omdbResult.awards : [];
  const awards = safeWikidata.length > 0 ? safeWikidata : safeOmdbAwards;

  const source =
    safeWikidata.length > 0 && safeOmdbAwards.length > 0
      ? "Wikidata & OMDb"
      : safeWikidata.length > 0
        ? "Wikidata"
        : safeOmdbAwards.length > 0
          ? "OMDb"
          : null;

  const summaryText = omdbResult?.raw
    ? omdbResult.raw
    : safeWikidata.length > 0
      ? `${safeWikidata.filter((a) => a.result === "Won").length} wins & ${safeWikidata.filter((a) => a.result === "Nominated").length} nominations`
      : null;

  return {
    awards,
    summary: summaryText,
    unreleased: false,
    source,
    imdbId: imdbId || omdbResult?.imdbId || null,
  };
};

export const groupAwardsByType = (awards = []) => {
  const grouped = {
    Oscar: [],
    "Golden Globe": [],
    BAFTA: [],
    Emmy: [],
    Other: [],
  };

  (Array.isArray(awards) ? awards : []).forEach((award) => {
    if (!award) return;
    const type = award.type || "Other";
    if (grouped[type]) {
      grouped[type].push(award);
    } else {
      grouped.Other.push(award);
    }
  });

  return grouped;
};

export const getAwardsSummary = (awards = []) => {
  const summary = {
    totalWins: 0,
    totalNominations: 0,
    byType: {},
  };

  (Array.isArray(awards) ? awards : []).forEach((award) => {
    if (!award) return;
    const count = award.count || 1;
    if (award.result === "Won") summary.totalWins += count;
    else if (award.result === "Nominated") summary.totalNominations += count;
  });

  return summary;
};
