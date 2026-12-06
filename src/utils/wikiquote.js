import axios from "axios";

const WIKIQUOTE_API = "https://en.wikiquote.org/w/api.php";
const WIKIDATA_SPARQL_API = "https://query.wikidata.org/sparql";

const normalizeTitle = (str) =>
  (str || "")
    .toLowerCase()
    .replace(/\s*\([^)]*\)/g, "")
    .replace(/[^a-z0-9]/g, "")
    .trim();

const cleanQuoteText = (text) => {
  if (!text) return "";
  return text
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&#91;/g, "[")
    .replace(/&#93;/g, "]")
    .replace(/\[\d+\]/g, "")
    .replace(/\[[^\]]*\]/g, "")
    .replace(/\s+/g, " ")
    .trim();
};

const NON_QUOTE_SECTIONS = [
  "cast",
  "about",
  "external links",
  "see also",
  "references",
  "trivia",
  "notes",
  "production",
  "reception",
  "slogan",
  "taglines",
  "tagline",
  "critic",
  "review",
  "contents",
  "bibliography",
  "further reading",
  "sources",
  "awards",
];

const isNoiseSection = (heading) => {
  const lower = (heading || "").toLowerCase().trim();
  if (!lower) return true;
  if (/^\d+$/.test(lower)) return true;
  if (lower.includes(" on ")) return true;
  return NON_QUOTE_SECTIONS.some(
    (noise) => lower === noise || lower.includes(noise),
  );
};

const isSceneOrGenericHeader = (heading) => {
  const lower = (heading || "").toLowerCase().trim();
  return (
    lower === "dialogue" ||
    lower === "quotes" ||
    lower === "memorable quotes" ||
    lower.startsWith("scene ") ||
    lower.startsWith("act ") ||
    lower.startsWith("part ") ||
    lower.startsWith("chapter ") ||
    lower.startsWith("opening") ||
    lower.startsWith("ending")
  );
};

const parseQuoteLine = (rawText, fallbackCharacter, boldSpeaker) => {
  const trimmed = (rawText || "").trim();
  if (!trimmed) return null;

  if (/^(\[[^\]]+\]|\([^)]+\))$/.test(trimmed)) {
    return null;
  }

  let character = fallbackCharacter;
  let quoteText = trimmed;

  if (boldSpeaker && trimmed.startsWith(`${boldSpeaker}:`)) {
    character = boldSpeaker;
    quoteText = trimmed.slice(boldSpeaker.length + 1).trim();
  } else if (trimmed.includes(":")) {
    const colonIdx = trimmed.indexOf(":");
    const possibleChar = trimmed.slice(0, colonIdx).trim();
    if (
      possibleChar &&
      possibleChar.split(/\s+/).length <= 4 &&
      /^[A-Za-z0-9\s.'"-]+$/.test(possibleChar) &&
      !isNoiseSection(possibleChar)
    ) {
      character = possibleChar;
      quoteText = trimmed.slice(colonIdx + 1).trim();
    }
  }

  quoteText = cleanQuoteText(quoteText);
  if (
    (quoteText.startsWith('"') && quoteText.endsWith('"')) ||
    (quoteText.startsWith("“") && quoteText.endsWith("”"))
  ) {
    quoteText = quoteText.slice(1, -1).trim();
  }

  if (
    !character ||
    character === "Unknown" ||
    character === "Skip" ||
    isNoiseSection(character) ||
    isSceneOrGenericHeader(character)
  ) {
    return null;
  }

  if (quoteText.length < 12 || quoteText.length > 400) {
    return null;
  }

  const lowerQuote = quoteText.toLowerCase();
  if (
    lowerQuote.startsWith("interview ") ||
    lowerQuote.startsWith("cited ") ||
    lowerQuote.startsWith("review ") ||
    lowerQuote.includes("wikipedia") ||
    lowerQuote.includes("imdb")
  ) {
    return null;
  }

  return {
    quote: quoteText,
    character,
    source: "Wikiquote",
    verified: true,
  };
};

const extractQuotesFromHtml = (htmlContent) => {
  if (!htmlContent) return [];

  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlContent, "text/html");

  const root = doc.querySelector(".mw-parser-output") || doc.body;
  if (!root) return [];

  root
    .querySelectorAll(".mw-editsection, sup.reference, #toc, .toc, table")
    .forEach((el) => el.remove());

  const quotes = [];
  const seenQuotes = new Set();
  let currentCharacter = "Unknown";
  let skipSection = false;

  const addQuote = (parsed) => {
    if (!parsed) return;
    const signature = parsed.quote.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (!signature || seenQuotes.has(signature)) return;
    seenQuotes.add(signature);
    quotes.push(parsed);
  };

  const elements = root.querySelectorAll("h2, h3, h4, dl, ul");

  elements.forEach((el) => {
    const tag = el.tagName.toLowerCase();

    if (tag === "h2") {
      const headline = (el.textContent || "").trim();
      if (isNoiseSection(headline)) {
        skipSection = true;
        currentCharacter = "Skip";
      } else {
        skipSection = false;
        currentCharacter = isSceneOrGenericHeader(headline)
          ? "Unknown"
          : headline;
      }
      return;
    }

    if (tag === "h3" || tag === "h4") {
      if (skipSection) return;
      const headline = (el.textContent || "").trim();
      if (isNoiseSection(headline)) {
        currentCharacter = "Skip";
      } else {
        currentCharacter = isSceneOrGenericHeader(headline)
          ? "Unknown"
          : headline;
      }
      return;
    }

    if (skipSection || currentCharacter === "Skip") return;

    if (tag === "dl") {
      if (el.parentElement?.closest("dl")) return;
      const dds = el.querySelectorAll(":scope > dd");
      dds.forEach((dd) => {
        const firstBold = dd.querySelector(":scope > b:first-child");
        const boldSpeaker = firstBold ? firstBold.textContent.trim() : null;
        addQuote(parseQuoteLine(dd.textContent, currentCharacter, boldSpeaker));
      });
      return;
    }

    if (tag === "ul") {
      if (el.parentElement?.closest("dl, ul")) return;
      const lis = el.querySelectorAll(":scope > li");
      lis.forEach((li) => {
        const clone = li.cloneNode(true);
        clone.querySelectorAll("ul, dl").forEach((nested) => nested.remove());
        const firstBold = clone.querySelector(":scope > b:first-child");
        const boldSpeaker = firstBold ? firstBold.textContent.trim() : null;
        addQuote(
          parseQuoteLine(clone.textContent, currentCharacter, boldSpeaker),
        );
      });
    }
  });

  return quotes;
};

const resolveWikiquoteTitleViaWikidata = async (
  tmdbId,
  imdbId,
  mediaType = "movie",
) => {
  const filters = [];
  if (tmdbId) {
    const prop = mediaType === "tv" ? "P4983" : "P4947";
    filters.push(`?film wdt:${prop} "${String(tmdbId).replace(/"/g, "")}".`);
  }
  if (imdbId && /^tt\d+$/.test(imdbId)) {
    filters.push(`?film wdt:P345 "${imdbId}".`);
  }

  if (filters.length === 0) return null;

  const unionClause =
    filters.length === 1
      ? filters[0]
      : filters.map((f) => `{ ${f} }`).join(" UNION ");

  const sparql = `
    SELECT ?wqTitle WHERE {
      ${unionClause}
      ?article schema:about ?film ;
               schema:isPartOf <https://en.wikiquote.org/> ;
               schema:name ?wqTitle .
    }
    LIMIT 1
  `;

  try {
    const res = await axios.get(WIKIDATA_SPARQL_API, {
      params: { format: "json", query: sparql },
      timeout: 6000,
    });
    const binding = res.data?.results?.bindings?.[0];
    return binding?.wqTitle?.value || null;
  } catch (error) {
    console.warn("[WIKIQUOTE] Wikidata sitelink lookup failed:", error.message);
    return null;
  }
};

const isStrictCandidateMatch = (wqTitle, searchTitle, year, mediaType) => {
  if (!wqTitle || !searchTitle) return false;

  const normalizedSearch = normalizeTitle(searchTitle);
  const normalizedWqBase = normalizeTitle(wqTitle);

  if (!normalizedSearch || normalizedWqBase !== normalizedSearch) {
    return false;
  }

  const parenMatch = wqTitle.match(/\(([^)]+)\)\s*$/);
  if (!parenMatch) {
    return true;
  }

  const qualifier = parenMatch[1].toLowerCase();
  const excludedQualifiers = [
    "novel",
    "book",
    "short story",
    "play",
    "album",
    "song",
    "soundtrack",
    "video game",
    "game",
    "comic",
    "musical",
  ];
  if (excludedQualifiers.some((q) => qualifier.includes(q))) {
    return false;
  }

  if (
    mediaType === "movie" &&
    (qualifier.includes("tv series") || qualifier.includes("television"))
  ) {
    return false;
  }
  if (mediaType === "tv" && qualifier.includes("film")) {
    return false;
  }

  const yearMatch = qualifier.match(/\b(19\d{2}|20\d{2})\b/);
  if (yearMatch && year) {
    const pageYear = parseInt(yearMatch[1], 10);
    if (Math.abs(pageYear - year) > 1) {
      return false;
    }
  }

  return true;
};

const verifyUnqualifiedPageMatchesWork = (htmlContent, year, mediaType) => {
  if (!htmlContent) return false;
  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlContent, "text/html");
  const leadParagraphs = Array.from(
    doc.querySelectorAll(".mw-parser-output > p"),
  )
    .slice(0, 3)
    .map((p) => p.textContent || "")
    .join(" ")
    .toLowerCase();

  if (!leadParagraphs) return false;

  const hasMediaKeyword =
    mediaType === "tv"
      ? /\b(television|tv series|sitcom|miniseries|animated series|series)\b/.test(
          leadParagraphs,
        )
      : /\b(film|movie|directed by|screenplay|animated)\b/.test(leadParagraphs);

  if (!hasMediaKeyword) return false;

  if (year) {
    const validYears = [String(year - 1), String(year), String(year + 1)];
    return validYears.some((y) => leadParagraphs.includes(y));
  }

  return true;
};

const searchWikiquoteStrictly = async (title, year, mediaType) => {
  const queries =
    mediaType === "tv"
      ? [
          `intitle:"${title}" (${year} TV series)`,
          `intitle:"${title}" (TV series)`,
          `intitle:"${title}" (${year})`,
          `intitle:"${title}"`,
        ]
      : [
          `intitle:"${title}" (${year} film)`,
          `intitle:"${title}" (film)`,
          `intitle:"${title}" (${year})`,
          `intitle:"${title}"`,
        ];

  for (const srsearch of queries) {
    const searchRes = await axios.get(WIKIQUOTE_API, {
      params: {
        action: "query",
        list: "search",
        srsearch,
        format: "json",
        origin: "*",
      },
      timeout: 5000,
    });

    const results = searchRes.data?.query?.search || [];
    const match = results.find((res) =>
      isStrictCandidateMatch(res.title, title, year, mediaType),
    );
    if (match) {
      return match.title;
    }
  }

  return null;
};

export const fetchQuotesFromWikiquote = async (
  title,
  year,
  mediaType = "movie",
  options = {},
) => {
  if (!title) return [];

  const { tmdbId = null, imdbId = null } = options;

  try {
    let wqPageTitle = await resolveWikiquoteTitleViaWikidata(
      tmdbId,
      imdbId,
      mediaType,
    );
    let verifiedByWikidata = Boolean(wqPageTitle);

    if (!wqPageTitle) {
      wqPageTitle = await searchWikiquoteStrictly(title, year, mediaType);
    }

    if (!wqPageTitle) {
      return [];
    }

    const parseRes = await axios.get(WIKIQUOTE_API, {
      params: {
        action: "parse",
        page: wqPageTitle,
        prop: "text",
        format: "json",
        origin: "*",
      },
      timeout: 5000,
    });

    const htmlContent = parseRes.data?.parse?.text?.["*"] || "";
    if (!htmlContent) {
      return [];
    }

    if (!verifiedByWikidata && !/\([^)]+\)\s*$/.test(wqPageTitle)) {
      if (!verifyUnqualifiedPageMatchesWork(htmlContent, year, mediaType)) {
        return [];
      }
    }

    return extractQuotesFromHtml(htmlContent);
  } catch (error) {
    console.error("[WIKIQUOTE] Error fetching quotes:", error.message);
    return [];
  }
};
