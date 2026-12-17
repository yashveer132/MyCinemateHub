import React, { useState } from "react";
import {
    getCompositeScore,
    parseRottenTomatoes,
    parseMetacritic,
    formatRuntime,
    formatNumber,
} from "../../utils/comparisonHelpers";
import "./comparison.scss";

const PRIORITIES = [
    { id: "balanced", label: "⚖️ Best Overall" },
    { id: "quick", label: "⚡ Shorter / Faster Watch" },
    { id: "critics", label: "🎓 Critics' Darling" },
    { id: "crowd", label: "🍿 Crowd-Pleaser" },
    { id: "prestige", label: "🏆 Most Decorated" },
];

const DecisionHelper = ({
    item1,
    item2,
    imdb1,
    imdb2,
    awards1,
    awards2,
    mediaType = "movie",
}) => {
    const [priority, setPriority] = useState("balanced");

    if (!item1 || !item2) return null;

    const title1 = item1.title || item1.name;
    const title2 = item2.title || item2.name;

    const comp1 = getCompositeScore(item1.vote_average, imdb1).score;
    const comp2 = getCompositeScore(item2.vote_average, imdb2).score;

    const rt1 = parseRottenTomatoes(imdb1?.additionalRatings?.rottenTomatoes)?.outOf10 || 0;
    const rt2 = parseRottenTomatoes(imdb2?.additionalRatings?.rottenTomatoes)?.outOf10 || 0;
    const mc1 = parseMetacritic(imdb1?.additionalRatings?.metacritic)?.outOf10 || 0;
    const mc2 = parseMetacritic(imdb2?.additionalRatings?.metacritic)?.outOf10 || 0;

    const critic1 = rt1 || mc1 ? (rt1 + mc1) / (rt1 && mc1 ? 2 : 1) : item1.vote_average || 0;
    const critic2 = rt2 || mc2 ? (rt2 + mc2) / (rt2 && mc2 ? 2 : 1) : item2.vote_average || 0;

    const prestige1 = (awards1?.wins || 0) * 3 + (awards1?.nominations || 0);
    const prestige2 = (awards2?.wins || 0) * 3 + (awards2?.nominations || 0);

    let winner = 1;
    let reason = "";

    if (priority === "quick") {
        if (mediaType === "movie") {
            const r1 = item1.runtime || 999;
            const r2 = item2.runtime || 999;
            winner = r1 <= r2 ? 1 : 2;
            const diff = Math.abs((item1.runtime || 0) - (item2.runtime || 0));
            reason =
                r1 === r2
                    ? `Both have the exact same runtime (${formatRuntime(item1.runtime)}).`
                    : `${winner === 1 ? title1 : title2} is ${diff} min shorter (${formatRuntime(winner === 1 ? item1.runtime : item2.runtime)} vs ${formatRuntime(winner === 1 ? item2.runtime : item1.runtime)}).`;
        } else {
            const e1 = item1.number_of_episodes || 9999;
            const e2 = item2.number_of_episodes || 9999;
            winner = e1 <= e2 ? 1 : 2;
            reason = `${winner === 1 ? title1 : title2} is a tighter commitment with ${winner === 1 ? e1 : e2} episodes vs ${winner === 1 ? e2 : e1} episodes.`;
        }
    } else if (priority === "critics") {
        winner = critic1 >= critic2 ? 1 : 2;
        reason = `Leads critic consensus with ${Math.max(critic1, critic2).toFixed(1)}/10 vs ${Math.min(critic1, critic2).toFixed(1)}/10.`;
    } else if (priority === "crowd") {
        const popScore1 = (item1.vote_average || 0) * Math.log10((item1.vote_count || 10) + 10);
        const popScore2 = (item2.vote_average || 0) * Math.log10((item2.vote_count || 10) + 10);
        winner = popScore1 >= popScore2 ? 1 : 2;
        const wItem = winner === 1 ? item1 : item2;
        reason = `Backed by ${formatNumber(wItem.vote_count)} audience votes with a ${wItem.vote_average?.toFixed(1)}/10 TMDB score.`;
    } else if (priority === "prestige") {
        if (prestige1 === 0 && prestige2 === 0) {
            winner = comp1 >= comp2 ? 1 : 2;
            reason =
                "Neither title has recorded major award wins or nominations yet — breaking the tie by overall rating.";
        } else if (prestige1 === prestige2) {
            winner = comp1 >= comp2 ? 1 : 2;
            reason = `Both are tied on awards prestige (${awards1?.wins || 0}W / ${awards1?.nominations || 0}N) — breaking the tie by overall rating.`;
        } else {
            winner = prestige1 > prestige2 ? 1 : 2;
            const wAw = winner === 1 ? awards1 : awards2;
            reason = `Holds ${wAw?.wins || 0} award wins and ${wAw?.nominations || 0} nominations across major circuits.`;
        }
    } else {
        winner = comp1 >= comp2 ? 1 : 2;
        reason = `Highest composite score across all rating sources (${Math.max(comp1, comp2)}/10 vs ${Math.min(comp1, comp2)}/10).`;
    }

    return (
        <div className="decisionHelperCard">
            <h3>🎯 Which One Should You Watch Tonight?</h3>
            <p className="decisionSub">
                Pick your mood or priority to get an instant data-backed recommendation:
            </p>
            <div className="priorityPills">
                {PRIORITIES.map((p) => (
                    <button
                        type="button"
                        key={p.id}
                        className={`priorityBtn ${priority === p.id ? "active" : ""}`}
                        onClick={() => setPriority(p.id)}
                    >
                        {p.label}
                    </button>
                ))}
            </div>
            <div className="decisionResult">
                <span className="pickBadge">Tonight&apos;s Pick</span>
                <div className="pickTitle">{winner === 1 ? title1 : title2}</div>
                <p className="pickReason">{reason}</p>
            </div>
        </div>
    );
};

export default DecisionHelper;
