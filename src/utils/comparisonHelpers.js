export const safeBarPercent = (value, maxValue) => {
    const num = Number(value) || 0;
    const max = Number(maxValue) || 0;
    if (num <= 0 || max <= 0) return 0;
    return Math.min(Math.max((num / max) * 100, 4), 100);
};

export const formatCurrency = (amount) => {
    if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
        return "N/A";
    }
    const num = Number(amount);
    if (num === 0) return "N/A";
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        notation: "compact",
        maximumFractionDigits: 1,
    }).format(num);
};

export const formatNumber = (num) => {
    if (num === null || num === undefined || Number.isNaN(Number(num)) || num === 0) {
        return "N/A";
    }
    return new Intl.NumberFormat("en-US", {
        notation: "compact",
        maximumFractionDigits: 1,
    }).format(Number(num));
};

export const formatRuntime = (minutes) => {
    if (!minutes || Number.isNaN(Number(minutes))) return "N/A";
    const mins = Math.round(Number(minutes));
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return `${m}m`;
    if (m === 0) return `${h}h`;
    return `${h}h ${m}m`;
};

export const formatBingeDuration = (totalMinutes) => {
    if (!totalMinutes || totalMinutes <= 0) return "N/A";
    const hours = Math.round(totalMinutes / 60);
    if (hours < 24) return `${hours}h`;
    const days = Math.floor(hours / 24);
    const remHours = hours % 24;
    return remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
};

export const parseRottenTomatoes = (rtString) => {
    if (!rtString || typeof rtString !== "string") return null;
    const match = rtString.match(/(\d+)\s*%/);
    if (!match) return null;
    const pct = parseInt(match[1], 10);
    return { raw: `${pct}%`, pct, outOf10: Number((pct / 10).toFixed(1)) };
};

export const parseMetacritic = (mcString) => {
    if (!mcString || typeof mcString !== "string") return null;
    const match = mcString.match(/(\d+)/);
    if (!match) return null;
    const score = parseInt(match[1], 10);
    return { raw: `${score}/100`, pct: score, outOf10: Number((score / 10).toFixed(1)) };
};

export const parseImdb = (imdbData) => {
    if (!imdbData?.rating || imdbData.rating === "N/A") return null;
    const val = parseFloat(imdbData.rating);
    if (Number.isNaN(val)) return null;
    return { raw: val.toFixed(1), outOf10: val, pct: Math.round(val * 10), votes: imdbData.votes };
};

export const getCompositeScore = (tmdbVoteAvg, imdbData) => {
    const scores = [];
    if (tmdbVoteAvg && Number(tmdbVoteAvg) > 0) {
        scores.push(Number(tmdbVoteAvg));
    }
    const imdb = parseImdb(imdbData);
    if (imdb) scores.push(imdb.outOf10);

    const rt = parseRottenTomatoes(imdbData?.additionalRatings?.rottenTomatoes);
    if (rt) scores.push(rt.outOf10);

    const mc = parseMetacritic(imdbData?.additionalRatings?.metacritic);
    if (mc) scores.push(mc.outOf10);

    if (scores.length === 0) return { score: 0, count: 0 };
    const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
    return { score: Number(avg.toFixed(1)), count: scores.length };
};

export const getCertification = (item, mediaType = "movie") => {
    if (!item) return "NR";
    if (mediaType === "movie") {
        const results = item.release_dates?.results || [];
        const us = results.find((r) => r.iso_3166_1 === "US") || results[0];
        const cert = us?.release_dates?.find((d) => d.certification?.trim())?.certification;
        return cert || "NR";
    }
    const results = item.content_ratings?.results || [];
    const us = results.find((r) => r.iso_3166_1 === "US") || results[0];
    return us?.rating?.trim() || "NR";
};

export const getKeyCrew = (credits, mediaType = "movie", item = null) => {
    const crew = credits?.crew || [];
    if (mediaType === "movie") {
        const directors = crew.filter((p) => p.job === "Director");
        const writers = crew.filter((p) =>
            ["Screenplay", "Writer", "Story"].includes(p.job),
        );
        const composers = crew.filter((p) =>
            ["Original Music Composer", "Music"].includes(p.job),
        );
        const cinematographers = crew.filter((p) =>
            ["Director of Photography", "Cinematography"].includes(p.job),
        );
        return {
            primaryLabel: "Director",
            primary: uniqueById(directors).slice(0, 2),
            writers: uniqueById(writers).slice(0, 3),
            composers: uniqueById(composers).slice(0, 2),
            cinematographers: uniqueById(cinematographers).slice(0, 2),
        };
    }

    const creators =
        item?.created_by?.length > 0
            ? item.created_by
            : crew.filter((p) => p.job === "Creator" || p.job === "Executive Producer");
    const composers = crew.filter((p) =>
        ["Original Music Composer", "Music", "Theme Music"].includes(p.job),
    );
    const writers = crew.filter((p) =>
        ["Writer", "Story", "Teleplay"].includes(p.job),
    );

    return {
        primaryLabel: "Creator",
        primary: uniqueById(creators).slice(0, 3),
        writers: uniqueById(writers).slice(0, 3),
        composers: uniqueById(composers).slice(0, 2),
        cinematographers: [],
    };
};

const uniqueById = (arr) => {
    const seen = new Set();
    return arr.filter((item) => {
        if (!item?.id || seen.has(item.id)) return false;
        seen.add(item.id);
        return true;
    });
};

export const getWatchProviders = (item, preferredRegion = "US") => {
    const results = item?.["watch/providers"]?.results;
    if (!results) return { region: preferredRegion, flatrate: [], rent: [], buy: [], link: null };

    const regionData =
        results[preferredRegion] ||
        results.US ||
        results.IN ||
        results.GB ||
        Object.values(results)[0];

    const regionCode =
        results[preferredRegion]
            ? preferredRegion
            : results.US
                ? "US"
                : results.IN
                    ? "IN"
                    : results.GB
                        ? "GB"
                        : Object.keys(results)[0] || preferredRegion;

    return {
        region: regionCode,
        flatrate: regionData?.flatrate || [],
        rent: regionData?.rent || [],
        buy: regionData?.buy || [],
        link: regionData?.link || null,
    };
};

export const getKeywords = (item, mediaType = "movie") => {
    if (!item?.keywords) return [];
    return mediaType === "movie"
        ? item.keywords.keywords || []
        : item.keywords.results || [];
};

export const getBestTrailer = (item) => {
    const videos = item?.videos?.results || [];
    const yt = videos.filter((v) => v.site === "YouTube" && v.key);
    if (yt.length === 0) return null;
    return (
        yt.find((v) => v.type === "Trailer" && v.official) ||
        yt.find((v) => v.type === "Trailer") ||
        yt.find((v) => v.type === "Teaser" && v.official) ||
        yt.find((v) => v.type === "Teaser") ||
        yt.find((v) => v.name?.toLowerCase().includes("trailer")) ||
        null
    );
};

export const parseOMDBSummary = (summary) => {
    if (!summary) return { wins: 0, nominations: 0 };
    const lowerSummary = summary.toLowerCase();
    let wins = 0;
    let nominations = 0;

    const winMatch = lowerSummary.match(/(?:won\s+(\d+))|(?:(\d+)\s+win(?:s)?)/i);
    if (winMatch) {
        const winNum = winMatch[1] || winMatch[2];
        if (winNum) wins = parseInt(winNum, 10);
    }

    const nomMatch = lowerSummary.match(
        /(?:nominated\s+for\s+(\d+))|(?:(\d+)\s+nomination(?:s)?)/i,
    );
    if (nomMatch) {
        const nomNum = nomMatch[1] || nomMatch[2];
        if (nomNum) nominations = parseInt(nomNum, 10);
    }

    const combinedMatch = lowerSummary.match(
        /(\d+)\s*wins?\s*&\s*(\d+)\s*nominations?/i,
    );
    if (combinedMatch) {
        wins = parseInt(combinedMatch[1], 10);
        nominations = parseInt(combinedMatch[2], 10);
    }

    return { wins, nominations };
};

export const getAwardsStats = (awardsData) => {
    if (!awardsData) return { wins: 0, nominations: 0 };

    let listWins = 0;
    let listNoms = 0;
    if (Array.isArray(awardsData.awards) && awardsData.awards.length > 0) {
        listWins = awardsData.awards.filter(
            (award) => award.result?.toLowerCase() === "won",
        ).length;
        listNoms = awardsData.awards.length;
    }

    const summaryStats = awardsData.summary
        ? parseOMDBSummary(awardsData.summary)
        : { wins: 0, nominations: 0 };

    return {
        wins: Math.max(listWins, summaryStats.wins),
        nominations: Math.max(listNoms, summaryStats.nominations),
    };
};

export const getDataSourceLabel = (source) => {
    if (!source) return "";
    if (source === "omdb_wikidata" || source === "local_db" || source === "wikidata") {
        return "(IMDb + Wikidata)";
    }
    return "(IMDb Data)";
};

export const getWinner = (value1, value2) => {
    const v1 = Number(value1) || 0;
    const v2 = Number(value2) || 0;
    if (v1 === 0 && v2 === 0) return null;
    if (v1 === v2) return null;
    return v1 > v2 ? 1 : 2;
};

export const computeVerdictScorecard = ({
    item1,
    item2,
    imdb1,
    imdb2,
    awards1,
    awards2,
    mediaType = "movie",
    seasonStats1 = null,
    seasonStats2 = null,
} = {}) => {
    if (!item1 || !item2) {
        return { score1: 0, score2: 0, winner: "tie", categories: [] };
    }
    const comp1 = getCompositeScore(item1?.vote_average, imdb1);
    const comp2 = getCompositeScore(item2?.vote_average, imdb2);

    const rt1 = parseRottenTomatoes(imdb1?.additionalRatings?.rottenTomatoes);
    const rt2 = parseRottenTomatoes(imdb2?.additionalRatings?.rottenTomatoes);
    const mc1 = parseMetacritic(imdb1?.additionalRatings?.metacritic);
    const mc2 = parseMetacritic(imdb2?.additionalRatings?.metacritic);

    const critic1 =
        rt1 && mc1
            ? (rt1.outOf10 + mc1.outOf10) / 2
            : rt1?.outOf10 || mc1?.outOf10 || item1.vote_average || 0;
    const critic2 =
        rt2 && mc2
            ? (rt2.outOf10 + mc2.outOf10) / 2
            : rt2?.outOf10 || mc2?.outOf10 || item2.vote_average || 0;

    const prestige1 = (awards1?.wins || 0) * 3 + (awards1?.nominations || 0);
    const prestige2 = (awards2?.wins || 0) * 3 + (awards2?.nominations || 0);

    const categories = [
        {
            id: "audience",
            label: "Overall Rating",
            val1: comp1.score ? `${comp1.score}/10` : "N/A",
            val2: comp2.score ? `${comp2.score}/10` : "N/A",
            winner: getWinner(comp1.score, comp2.score),
        },
        {
            id: "critics",
            label: rt1 || mc1 || rt2 || mc2 ? "Critic Consensus" : "TMDB Score",
            val1: critic1 ? `${critic1.toFixed(1)}/10` : "N/A",
            val2: critic2 ? `${critic2.toFixed(1)}/10` : "N/A",
            winner: getWinner(critic1, critic2),
        },
        {
            id: "votes",
            label: "Fan Engagement",
            val1: formatNumber(item1.vote_count),
            val2: formatNumber(item2.vote_count),
            winner: getWinner(item1.vote_count, item2.vote_count),
        },
        {
            id: "awards",
            label: "Awards Prestige",
            val1: `${awards1?.wins || 0}W / ${awards1?.nominations || 0}N`,
            val2: `${awards2?.wins || 0}W / ${awards2?.nominations || 0}N`,
            winner: getWinner(prestige1, prestige2),
        },
    ];

    if (mediaType === "movie") {
        const roi1 =
            item1.budget > 0 && item1.revenue > 0
                ? ((item1.revenue - item1.budget) / item1.budget) * 100
                : 0;
        const roi2 =
            item2.budget > 0 && item2.revenue > 0
                ? ((item2.revenue - item2.budget) / item2.budget) * 100
                : 0;

        categories.push(
            {
                id: "boxoffice",
                label: "Box Office",
                val1: formatCurrency(item1.revenue),
                val2: formatCurrency(item2.revenue),
                winner: getWinner(item1.revenue, item2.revenue),
            },
            {
                id: "roi",
                label: "Box Office ROI",
                val1: roi1 !== 0 ? `${Math.round(roi1)}%` : "N/A",
                val2: roi2 !== 0 ? `${Math.round(roi2)}%` : "N/A",
                winner: getWinner(roi1, roi2),
            },
        );
    } else {
        const avgSeason1 = seasonStats1?.overallAvg || item1.vote_average || 0;
        const avgSeason2 = seasonStats2?.overallAvg || item2.vote_average || 0;

        categories.push(
            {
                id: "scale",
                label: "Episode Catalog",
                val1: `${item1.number_of_episodes || 0} eps`,
                val2: `${item2.number_of_episodes || 0} eps`,
                winner: getWinner(item1.number_of_episodes, item2.number_of_episodes),
            },
            {
                id: "consistency",
                label: "Season Quality",
                val1: avgSeason1 ? `${Number(avgSeason1).toFixed(1)}/10` : "N/A",
                val2: avgSeason2 ? `${Number(avgSeason2).toFixed(1)}/10` : "N/A",
                winner: getWinner(avgSeason1, avgSeason2),
            },
        );
    }

    let score1 = 0;
    let score2 = 0;
    let ties = 0;
    categories.forEach((c) => {
        if (c.winner === 1) score1 += 1;
        else if (c.winner === 2) score2 += 1;
        else ties += 1;
    });

    return {
        score1,
        score2,
        ties,
        winner: score1 > score2 ? 1 : score2 > score1 ? 2 : 0,
        categories,
    };
};

export const buildRadarData = ({
    item1,
    item2,
    imdb1,
    imdb2,
    awards1,
    awards2,
    mediaType = "movie",
} = {}) => {
    if (!item1 || !item2) return [];
    const normPair = (v1, v2) => {
        const a = Number(v1) || 0;
        const b = Number(v2) || 0;
        const max = Math.max(a, b, 1);
        return [Math.round((a / max) * 100), Math.round((b / max) * 100)];
    };

    const comp1 = getCompositeScore(item1.vote_average, imdb1).score;
    const comp2 = getCompositeScore(item2.vote_average, imdb2).score;

    const rt1 = parseRottenTomatoes(imdb1?.additionalRatings?.rottenTomatoes)?.pct;
    const rt2 = parseRottenTomatoes(imdb2?.additionalRatings?.rottenTomatoes)?.pct;
    const mc1 = parseMetacritic(imdb1?.additionalRatings?.metacritic)?.pct;
    const mc2 = parseMetacritic(imdb2?.additionalRatings?.metacritic)?.pct;

    const critic1 = rt1 || mc1 || Math.round((item1.vote_average || 0) * 10);
    const critic2 = rt2 || mc2 || Math.round((item2.vote_average || 0) * 10);

    const [pop1, pop2] = normPair(item1.popularity, item2.popularity);
    const [votes1, votes2] = normPair(item1.vote_count, item2.vote_count);
    const [aw1, aw2] = normPair(
        (awards1?.wins || 0) * 3 + (awards1?.nominations || 0),
        (awards2?.wins || 0) * 3 + (awards2?.nominations || 0),
    );
    const [scale1, scale2] =
        mediaType === "movie"
            ? normPair(item1.revenue || item1.budget, item2.revenue || item2.budget)
            : normPair(item1.number_of_episodes, item2.number_of_episodes);

    return [
        {
            metric: "Rating",
            A: Math.round(comp1 * 10),
            B: Math.round(comp2 * 10),
        },
        {
            metric: "Critics",
            A: critic1,
            B: critic2,
        },
        {
            metric: "Popularity",
            A: pop1,
            B: pop2,
        },
        {
            metric: "Votes",
            A: votes1,
            B: votes2,
        },
        {
            metric: "Prestige",
            A: aw1,
            B: aw2,
        },
        {
            metric: mediaType === "movie" ? "Box Office" : "Catalog",
            A: scale1,
            B: scale2,
        },
    ];
};

export const FEATURED_MATCHUPS = {
    movie: [
        {
            id1: 27205,
            title1: "Inception",
            id2: 157336,
            title2: "Interstellar",
            tag: "Nolan Sci-Fi Clash",
        },
        {
            id1: 155,
            title1: "The Dark Knight",
            id2: 872585,
            title2: "Oppenheimer",
            tag: "Masterpiece Showdown",
        },
        {
            id1: 496243,
            title1: "Parasite",
            id2: 545611,
            title2: "Everything Everywhere All at Once",
            tag: "Best Picture Icons",
        },
        {
            id1: 299534,
            title1: "Avengers: Endgame",
            id2: 19995,
            title2: "Avatar",
            tag: "Box Office Titans",
        },
    ],
    tv: [
        {
            id1: 1396,
            title1: "Breaking Bad",
            id2: 1399,
            title2: "Game of Thrones",
            tag: "Prestige TV Legends",
        },
        {
            id1: 66732,
            title1: "Stranger Things",
            id2: 70523,
            title2: "Dark",
            tag: "Sci-Fi Mystery",
        },
        {
            id1: 2316,
            title1: "The Office",
            id2: 1668,
            title2: "Friends",
            tag: "Sitcom Classics",
        },
        {
            id1: 100088,
            title1: "The Last of Us",
            id2: 87108,
            title2: "Chernobyl",
            tag: "HBO Powerhouses",
        },
    ],
};
