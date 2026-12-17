import React, { useState } from "react";
import { getBestTrailer } from "../../utils/comparisonHelpers";
import "./comparison.scss";

const TrailerFaceOff = ({ item1, item2 }) => {
    const trailer1 = item1 ? getBestTrailer(item1) : null;
    const trailer2 = item2 ? getBestTrailer(item2) : null;
    const [activeSide, setActiveSide] = useState(trailer1 ? 1 : 2);

    if (!item1 || !item2 || (!trailer1 && !trailer2)) return null;

    const title1 = item1.title || item1.name;
    const title2 = item2.title || item2.name;
    const current = activeSide === 1 ? trailer1 : trailer2;

    return (
        <div className="trailerFaceOffSection">
            <div className="trailerHeader">
                <h3>Trailer Face-Off</h3>
                <div className="trailerTabs">
                    {trailer1 && (
                        <button
                            type="button"
                            className={`trailerTab ${activeSide === 1 ? "active" : ""}`}
                            onClick={() => setActiveSide(1)}
                        >
                            ▶ {title1}
                        </button>
                    )}
                    {trailer2 && (
                        <button
                            type="button"
                            className={`trailerTab ${activeSide === 2 ? "active trailerTab--2" : ""}`}
                            onClick={() => setActiveSide(2)}
                        >
                            ▶ {title2}
                        </button>
                    )}
                </div>
            </div>

            {current && (
                <div className="trailerFrameWrap">
                    <iframe
                        key={current.key}
                        src={`https://www.youtube.com/embed/${current.key}?rel=0`}
                        title={current.name || "Official Trailer"}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                    />
                </div>
            )}
        </div>
    );
};

export default TrailerFaceOff;
