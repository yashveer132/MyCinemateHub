import React, { useState } from "react";
import "./comparison.scss";

const VerdictScorecard = ({
    title1,
    title2,
    scorecard,
    onSwap,
    onChange1,
    onChange2,
    onReset,
}) => {
    const [copied, setCopied] = useState(false);

    const handleCopyLink = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            setCopied(false);
        }
    };

    if (!scorecard) return null;
    const { score1 = 0, score2 = 0, winner = "tie", categories = [] } = scorecard;

    return (
        <div className="verdictWrapper">
            <div className="arenaToolbar">
                <div className="toolbarGroup">
                    <button type="button" className="toolBtn" onClick={onSwap} title="Swap sides">
                        ⇄ Swap Sides
                    </button>
                    <button type="button" className="toolBtn" onClick={onChange1}>
                        ✎ Change Left
                    </button>
                    <button type="button" className="toolBtn" onClick={onChange2}>
                        ✎ Change Right
                    </button>
                </div>
                <div className="toolbarGroup">
                    <button type="button" className="toolBtn toolBtn--accent" onClick={handleCopyLink}>
                        {copied ? "✓ Link Copied" : "🔗 Share Matchup"}
                    </button>
                    <button type="button" className="toolBtn toolBtn--ghost" onClick={onReset}>
                        ✕ New Matchup
                    </button>
                </div>
            </div>

            <div className="verdictBanner">
                <div className="verdictHeader">
                    <div className={`verdictTeam ${winner === 1 ? "isWinner" : ""}`}>
                        <span className="teamName">{title1}</span>
                        {winner === 1 && <span className="crownTag">🏆 Overall Winner</span>}
                    </div>

                    <div className="verdictScoreBox">
                        <span className="scoreNum scoreNum--1">{score1}</span>
                        <span className="scoreSep">:</span>
                        <span className="scoreNum scoreNum--2">{score2}</span>
                        <span className="scoreSub">
                            {winner === 0 ? "Dead Even Tie" : "Category Score"}
                        </span>
                    </div>

                    <div className={`verdictTeam verdictTeam--right ${winner === 2 ? "isWinner" : ""}`}>
                        <span className="teamName">{title2}</span>
                        {winner === 2 && <span className="crownTag">🏆 Overall Winner</span>}
                    </div>
                </div>

                <div className="verdictCategories">
                    {categories.map((cat) => (
                        <div key={cat.id} className="verdictCatCard">
                            <div className="catTitle">{cat.label}</div>
                            <div className="catValues">
                                <span className={cat.winner === 1 ? "catVal win1" : "catVal"}>
                                    {cat.val1}
                                </span>
                                <span className="catDot">•</span>
                                <span className={cat.winner === 2 ? "catVal win2" : "catVal"}>
                                    {cat.val2}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default VerdictScorecard;
