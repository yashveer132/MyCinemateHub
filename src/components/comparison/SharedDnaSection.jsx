import React from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { getKeywords, getWatchProviders } from "../../utils/comparisonHelpers";
import "./comparison.scss";

const SharedDnaSection = ({
    item1,
    item2,
    credits1,
    credits2,
    mediaType = "movie",
}) => {
    const navigate = useNavigate();
    const { url } = useSelector((state) => state.home);
    const logoBase = url?.poster || "https://image.tmdb.org/t/p/w200";

    if (!item1 || !item2) return null;

    const title1 = item1.title || item1.name;
    const title2 = item2.title || item2.name;

    const genres1 = item1.genres || [];
    const genres2 = item2.genres || [];
    const sharedGenres = genres1.filter((g1) =>
        genres2.some((g2) => g2.id === g1.id),
    );

    const kw1 = getKeywords(item1, mediaType);
    const kw2 = getKeywords(item2, mediaType);
    const sharedKeywords = kw1.filter((k1) =>
        kw2.some((k2) => k2.id === k1.id),
    );

    const cast1 = credits1?.cast || [];
    const cast2 = credits2?.cast || [];
    const sharedCast = cast1
        .filter((a1) => cast2.some((a2) => a2.id === a1.id))
        .slice(0, 8)
        .map((a1) => ({
            ...a1,
            char2: cast2.find((a2) => a2.id === a1.id)?.character,
        }));

    const crew1 = credits1?.crew || [];
    const crew2 = credits2?.crew || [];
    const sharedCrewMap = new Map();
    crew1.forEach((c1) => {
        const match = crew2.find((c2) => c2.id === c1.id);
        if (match && !sharedCrewMap.has(c1.id)) {
            sharedCrewMap.set(c1.id, {
                id: c1.id,
                name: c1.name,
                job1: c1.job,
                job2: match.job,
            });
        }
    });
    const sharedCrew = Array.from(sharedCrewMap.values()).slice(0, 6);

    const wp1 = getWatchProviders(item1);
    const wp2 = getWatchProviders(item2);
    const sharedFlatrate = wp1.flatrate.filter((p1) =>
        wp2.flatrate.some((p2) => p2.provider_id === p1.provider_id),
    );

    const hasAnyShared =
        sharedGenres.length > 0 ||
        sharedKeywords.length > 0 ||
        sharedCast.length > 0 ||
        sharedCrew.length > 0 ||
        sharedFlatrate.length > 0;

    return (
        <div className="sharedDnaSection">
            <div className="dnaBlock">
                <h3>Shared DNA &amp; Connections</h3>
                {!hasAnyShared ? (
                    <p className="dnaEmpty">
                        These two titles come from completely different creative worlds — no
                        overlapping genres, cast, crew, or themes found.
                    </p>
                ) : (
                    <div className="dnaGrid">
                        {sharedGenres.length > 0 && (
                            <div className="dnaCard">
                                <h4>Shared Genres</h4>
                                <div className="dnaChips">
                                    {sharedGenres.map((g) => (
                                        <span key={g.id} className="dnaChip dnaChip--genre">
                                            {g.name}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {sharedKeywords.length > 0 && (
                            <div className="dnaCard">
                                <h4>Shared Themes &amp; Keywords</h4>
                                <div className="dnaChips">
                                    {sharedKeywords.slice(0, 10).map((k) => (
                                        <span key={k.id} className="dnaChip dnaChip--kw">
                                            #{k.name}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {sharedCast.length > 0 && (
                            <div className="dnaCard dnaCard--wide">
                                <h4>Shared Cast ({sharedCast.length})</h4>
                                <div className="sharedPeopleList">
                                    {sharedCast.map((actor) => (
                                        <button
                                            type="button"
                                            key={actor.id}
                                            className="sharedPersonChip"
                                            onClick={() => navigate(`/person/${actor.id}`)}
                                        >
                                            <span className="personName">{actor.name}</span>
                                            <span className="personRoles">
                                                {actor.character || "Cast"} / {actor.char2 || "Cast"}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {sharedCrew.length > 0 && (
                            <div className="dnaCard dnaCard--wide">
                                <h4>Shared Crew ({sharedCrew.length})</h4>
                                <div className="sharedPeopleList">
                                    {sharedCrew.map((person) => (
                                        <button
                                            type="button"
                                            key={person.id}
                                            className="sharedPersonChip"
                                            onClick={() => navigate(`/person/${person.id}`)}
                                        >
                                            <span className="personName">{person.name}</span>
                                            <span className="personRoles">
                                                {person.job1 === person.job2
                                                    ? person.job1
                                                    : `${person.job1} / ${person.job2}`}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {(wp1.flatrate.length > 0 || wp2.flatrate.length > 0) && (
                <div className="watchProvidersBlock">
                    <h3>Where to Watch</h3>
                    <div className="providersCompareGrid">
                        <div className="providerCol">
                            <h4>
                                {title1} <span className="regionBadge">{wp1.region}</span>
                            </h4>
                            {wp1.flatrate.length > 0 ? (
                                <div className="providerLogos">
                                    {wp1.flatrate.slice(0, 6).map((p) => {
                                        const isShared = sharedFlatrate.some(
                                            (s) => s.provider_id === p.provider_id,
                                        );
                                        return (
                                            <div
                                                key={p.provider_id}
                                                className={`providerPill ${isShared ? "shared" : ""}`}
                                                title={p.provider_name}
                                            >
                                                {p.logo_path && (
                                                    <img
                                                        src={logoBase + p.logo_path}
                                                        alt={p.provider_name}
                                                        loading="lazy"
                                                    />
                                                )}
                                                <span>{p.provider_name}</span>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <p className="noProviders">No streaming data for {wp1.region}</p>
                            )}
                        </div>

                        <div className="providerCol">
                            <h4>
                                {title2} <span className="regionBadge">{wp2.region}</span>
                            </h4>
                            {wp2.flatrate.length > 0 ? (
                                <div className="providerLogos">
                                    {wp2.flatrate.slice(0, 6).map((p) => {
                                        const isShared = sharedFlatrate.some(
                                            (s) => s.provider_id === p.provider_id,
                                        );
                                        return (
                                            <div
                                                key={p.provider_id}
                                                className={`providerPill ${isShared ? "shared" : ""}`}
                                                title={p.provider_name}
                                            >
                                                {p.logo_path && (
                                                    <img
                                                        src={logoBase + p.logo_path}
                                                        alt={p.provider_name}
                                                        loading="lazy"
                                                    />
                                                )}
                                                <span>{p.provider_name}</span>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <p className="noProviders">No streaming data for {wp2.region}</p>
                            )}
                        </div>
                    </div>
                    {sharedFlatrate.length > 0 && (
                        <p className="sharedProviderNote">
                            ✓ Highlighted platforms stream both titles!
                        </p>
                    )}
                </div>
            )}
        </div>
    );
};

export default SharedDnaSection;
