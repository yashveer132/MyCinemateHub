import axios from "axios";

const WIKIDATA_SPARQL_API = "https://query.wikidata.org/sparql";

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
    SELECT DISTINCT ?awardLabel ?result ?pointInTime WHERE {
      ${unionClause}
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

      const dateVal = row.pointInTime?.value;
      const year = dateVal ? new Date(dateVal).getUTCFullYear() : null;
      const validYear = year && !Number.isNaN(year) ? year : "";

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

    if (response.data?.Response === "True" && response.data?.Awards) {
      return parseOMDbAwards(response.data.Awards, year);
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
} = {}) => {
  const [omdbResult, wikidataAwards] = await Promise.all([
    fetchAwardsFromOMDb(title, year, mediaType, imdbId),
    fetchAwardsFromWikidata({ tmdbId, imdbId, mediaType }),
  ]);

  const safeWikidata = Array.isArray(wikidataAwards) ? wikidataAwards : [];
  const safeOmdbAwards = Array.isArray(omdbResult?.awards) ? omdbResult.awards : [];
  const awards = safeWikidata.length > 0 ? safeWikidata : safeOmdbAwards;

  const summaryText = omdbResult?.raw
    ? omdbResult.raw
    : safeWikidata.length > 0
      ? `${safeWikidata.filter((a) => a.result === "Won").length} wins & ${safeWikidata.filter((a) => a.result === "Nominated").length} nominations`
      : null;

  return {
    awards,
    summary: summaryText,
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
