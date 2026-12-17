import React from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { getKeywords } from "../../utils/comparisonHelpers";
import Img from "../lazyLoadImage/Img";
import PosterFallback from "../../assets/no-poster.png";
import "./comparison.scss";

export const UniqueVibes = ({ item1, item2, mediaType = "movie" }) => {
    if (!item1 || !item2) return null;

    const kw1 = getKeywords(item1, mediaType);
    const kw2 = getKeywords(item2, mediaType);

    const ids1 = new Set(kw1.map((k) => k.id));
    const ids2 = new Set(kw2.map((k) => k.id));

    const unique1 = kw1.filter((k) => !ids2.has(k.id)).slice(0, 8);
    const unique2 = kw2.filter((k) => !ids1.has(k.id)).slice(0, 8);

    if (unique1.length === 0 && unique2.length === 0) return null;

    const title1 = item1.title || item1.name;
    const title2 = item2.title || item2.name;

    return (
        <div className="uniqueVibesBlock">
            <h3>✨ What Sets Each Apart (Unique Vibes)</h3>
            <div className="vibesGrid">
                <div className="vibeCol">
                    <h4>Only in {title1}</h4>
                    <div className="vibeTags">
                        {unique1.length > 0 ? (
                            unique1.map((k) => (
                                <span key={k.id} className="vibeTag">
                                    #{k.name}
                                </span>
                            ))
                        ) : (
                            <span className="vibeTag">No unique keywords</span>
                        )}
                    </div>
                </div>
                <div className="vibeCol">
                    <h4>Only in {title2}</h4>
                    <div className="vibeTags">
                        {unique2.length > 0 ? (
                            unique2.map((k) => (
                                <span key={k.id} className="vibeTag">
                                    #{k.name}
                                </span>
                            ))
                        ) : (
                            <span className="vibeTag">No unique keywords</span>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export const OverlapRecommendations = ({
    item1,
    item2,
    mediaType = "movie",
}) => {
    const navigate = useNavigate();
    const { url } = useSelector((state) => state.home);
    const posterUrl = url?.poster || "https://image.tmdb.org/t/p/w500";

    const recs1 = item1?.recommendations?.results || [];
    const recs2 = item2?.recommendations?.results || [];

    const overlap = recs1
        .filter(
            (r1) =>
                String(r1.id) !== String(item1.id) &&
                String(r1.id) !== String(item2.id) &&
                recs2.some((r2) => r2.id === r1.id),
        )
        .slice(0, 6);

    if (overlap.length === 0) return null;

    return (
        <div className="overlapRecsSection">
            <h3>🔗 Bridging Both Worlds</h3>
            <p className="overlapSub">
                Titles recommended by viewers of both{" "}
                <strong>{item1.title || item1.name}</strong> and{" "}
                <strong>{item2.title || item2.name}</strong>
            </p>
            <div className="overlapGrid">
                {overlap.map((item) => (
                    <button
                        type="button"
                        key={item.id}
                        className="overlapCard"
                        onClick={() => navigate(`/${mediaType}/${item.id}`)}
                    >
                        <div className="overlapPoster">
                            <Img
                                src={
                                    item.poster_path ? posterUrl + item.poster_path : PosterFallback
                                }
                            />
                        </div>
                        <div className="overlapTitle">{item.title || item.name}</div>
                        {item.vote_average > 0 && (
                            <div className="overlapMeta">★ {item.vote_average.toFixed(1)}</div>
                        )}
                    </button>
                ))}
            </div>
        </div>
    );
};
