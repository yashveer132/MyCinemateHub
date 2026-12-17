import React, { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import { fetchDataFromApi } from "../../utils/api";
import { FEATURED_MATCHUPS } from "../../utils/comparisonHelpers";
import Img from "../lazyLoadImage/Img";
import Spinner from "../spinner/Spinner";
import Carousel from "../carousel/Carousel";
import PosterFallback from "../../assets/no-poster.png";
import formatDate from "../../utils/formatDate";
import "./comparison.scss";

const SearchSlot = ({
    label,
    mediaType,
    selectedItem,
    excludeId,
    onSelect,
    onClear,
    posterUrl,
    placeholder,
}) => {
    const [query, setQuery] = useState("");
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [hasSearched, setHasSearched] = useState(false);

    useEffect(() => {
        const trimmed = query.trim();
        if (!trimmed) {
            setResults([]);
            setHasSearched(false);
            return;
        }

        const timer = setTimeout(async () => {
            setLoading(true);
            try {
                const endpoint = mediaType === "tv" ? "/search/tv" : "/search/movie";
                const res = await fetchDataFromApi(
                    `${endpoint}?query=${encodeURIComponent(trimmed)}&page=1`,
                );
                const filtered = (res?.results || [])
                    .filter((item) => String(item.id) !== String(excludeId))
                    .slice(0, 8);
                setResults(filtered);
                setHasSearched(true);
            } catch {
                setResults([]);
                setHasSearched(true);
            } finally {
                setLoading(false);
            }
        }, 350);

        return () => clearTimeout(timer);
    }, [query, mediaType, excludeId]);

    if (selectedItem) {
        const title = selectedItem.title || selectedItem.name;
        const date = selectedItem.release_date || selectedItem.first_air_date;
        return (
            <div className="slotCard slotCard--filled">
                <span className="slotLabel">{label}</span>
                <div className="selectedPreview">
                    <div className="previewPoster">
                        <Img
                            src={
                                selectedItem.poster_path
                                    ? posterUrl + selectedItem.poster_path
                                    : PosterFallback
                            }
                        />
                    </div>
                    <div className="previewInfo">
                        <h3>{title}</h3>
                        {date && <p className="previewDate">{formatDate(date)}</p>}
                        {selectedItem.vote_average > 0 && (
                            <span className="previewRating">
                                ★ {selectedItem.vote_average.toFixed(1)}
                            </span>
                        )}
                        {onClear && (
                            <button
                                type="button"
                                className="changeBtn"
                                onClick={onClear}
                            >
                                Change {mediaType === "tv" ? "Series" : "Movie"}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="slotCard">
            <span className="slotLabel">{label}</span>
            <div className="slotSearchBox">
                <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={placeholder}
                    aria-label={label}
                />
                {query && (
                    <button
                        type="button"
                        className="clearInputBtn"
                        onClick={() => setQuery("")}
                        aria-label="Clear search"
                    >
                        ✕
                    </button>
                )}
            </div>

            {loading && (
                <div className="slotLoading">
                    <Spinner compact />
                </div>
            )}

            {!loading && hasSearched && results.length === 0 && (
                <div className="slotEmpty">
                    No {mediaType === "tv" ? "series" : "movies"} found for &ldquo;{query}&rdquo;
                </div>
            )}

            {!loading && results.length > 0 && (
                <div className="slotResults">
                    {results.map((item) => {
                        const title = item.title || item.name;
                        const date = item.release_date || item.first_air_date;
                        return (
                            <button
                                type="button"
                                key={item.id}
                                className="slotResultItem"
                                onClick={() => {
                                    onSelect(item);
                                    setQuery("");
                                    setResults([]);
                                }}
                            >
                                <div className="resultThumb">
                                    <Img
                                        src={
                                            item.poster_path
                                                ? posterUrl + item.poster_path
                                                : PosterFallback
                                        }
                                    />
                                </div>
                                <div className="resultMeta">
                                    <span className="resultTitle">{title}</span>
                                    <span className="resultSub">
                                        {date ? formatDate(date) : "Unknown date"}
                                        {item.vote_average > 0 && ` • ★ ${item.vote_average.toFixed(1)}`}
                                    </span>
                                </div>
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

const ComparisonSelector = ({
    mode = "empty",
    mediaType = "movie",
    item1 = null,
    excludeId = null,
    similarItems = [],
    onSelectPair,
    onSelectSlot2,
    onClearSlot1,
    onCloseModal,
}) => {
    const { url } = useSelector((state) => state.home);
    const posterUrl = url?.poster || "https://image.tmdb.org/t/p/w500";
    const [slot1Draft, setSlot1Draft] = useState(null);
    const [slot2Draft, setSlot2Draft] = useState(null);
    const [trending, setTrending] = useState([]);

    useEffect(() => {
        if (mode === "pickSecond") return;
        let active = true;
        fetchDataFromApi(`/trending/${mediaType}/week`)
            .then((res) => {
                if (active && res?.results) {
                    setTrending(
                        res.results
                            .filter((r) => String(r.id) !== String(excludeId))
                            .slice(0, 8),
                    );
                }
            })
            .catch(() => {
                if (active) setTrending([]);
            });
        return () => {
            active = false;
        };
    }, [mediaType, mode, excludeId]);

    const handleDraftSelect1 = (item) => {
        if (slot2Draft && String(slot2Draft.id) === String(item.id)) return;
        setSlot1Draft(item);
        if (slot2Draft) {
            onSelectPair(item.id, slot2Draft.id);
        }
    };

    const handleDraftSelect2 = (item) => {
        if (slot1Draft && String(slot1Draft.id) === String(item.id)) return;
        setSlot2Draft(item);
        if (slot1Draft) {
            onSelectPair(slot1Draft.id, item.id);
        }
    };

    const handleTrendingClick = (item) => {
        if (mode === "modal") {
            onSelectSlot2(item);
            return;
        }
        if (!slot1Draft) {
            setSlot1Draft(item);
        } else if (String(slot1Draft.id) !== String(item.id)) {
            onSelectPair(slot1Draft.id, item.id);
        }
    };

    if (mode === "modal") {
        return (
            <div className="cmpModalOverlay" onClick={onCloseModal}>
                <div
                    className="cmpModalContent"
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="cmpModalHeader">
                        <h2>
                            Select {mediaType === "tv" ? "Series" : "Movie"}
                        </h2>
                        <button
                            type="button"
                            className="cmpModalClose"
                            onClick={onCloseModal}
                            aria-label="Close selector"
                        >
                            ✕
                        </button>
                    </div>
                    <SearchSlot
                        label={`Search ${mediaType === "tv" ? "TV Series" : "Movies"}`}
                        mediaType={mediaType}
                        excludeId={excludeId}
                        onSelect={(item) => onSelectSlot2(item)}
                        posterUrl={posterUrl}
                        placeholder={`Type a ${mediaType === "tv" ? "series" : "movie"} title...`}
                    />
                    {trending.length > 0 && (
                        <div className="modalTrending">
                            <h4>Trending This Week</h4>
                            <div className="trendingChips">
                                {trending.map((item) => (
                                    <button
                                        type="button"
                                        key={item.id}
                                        className="trendingChip"
                                        onClick={() => handleTrendingClick(item)}
                                    >
                                        {item.title || item.name}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        );
    }

    if (mode === "pickSecond" && item1) {
        return (
            <div className="cmpSelectorArena">
                <div className="arenaHeader">
                    <h1>
                        Compare <span className="accentText">{item1.title || item1.name}</span> with...
                    </h1>
                    <p className="arenaSubtitle">
                        Search for a challenger below or pick from similar genre recommendations.
                    </p>
                </div>

                <div className="dualSlotGrid">
                    <SearchSlot
                        label={mediaType === "tv" ? "Series 1" : "Movie 1"}
                        mediaType={mediaType}
                        selectedItem={item1}
                        onClear={onClearSlot1}
                        posterUrl={posterUrl}
                    />
                    <div className="arenaVsBadge">VS</div>
                    <SearchSlot
                        label={mediaType === "tv" ? "Pick Series 2" : "Pick Movie 2"}
                        mediaType={mediaType}
                        excludeId={item1.id}
                        onSelect={onSelectSlot2}
                        posterUrl={posterUrl}
                        placeholder={`Search ${mediaType === "tv" ? "series" : "movie"} to compare...`}
                    />
                </div>

                {Array.isArray(similarItems) && similarItems.length > 0 && (
                    <div className="similarCarouselWrap">
                        <Carousel
                            title="Similar Genre Picks"
                            data={similarItems}
                            loading={false}
                            endpoint={mediaType}
                            onCardClick={onSelectSlot2}
                        />
                    </div>
                )}
            </div>
        );
    }

    const featured = FEATURED_MATCHUPS[mediaType] || [];

    return (
        <div className="cmpSelectorArena">
            <div className="arenaHeader">
                <h1>
                    {mediaType === "tv" ? "Series" : "Movie"} Head-to-Head Arena
                </h1>
                <p className="arenaSubtitle">
                    Compare ratings across IMDb, TMDB, Rotten Tomatoes &amp; Metacritic,
                    awards, streaming availability, and deep performance analytics.
                </p>
            </div>

            <div className="dualSlotGrid">
                <SearchSlot
                    label={mediaType === "tv" ? "Contender 1 (Series)" : "Contender 1 (Movie)"}
                    mediaType={mediaType}
                    selectedItem={slot1Draft}
                    excludeId={slot2Draft?.id}
                    onSelect={handleDraftSelect1}
                    onClear={() => setSlot1Draft(null)}
                    posterUrl={posterUrl}
                    placeholder={`Search first ${mediaType === "tv" ? "series" : "movie"}...`}
                />
                <div className="arenaVsBadge">VS</div>
                <SearchSlot
                    label={mediaType === "tv" ? "Contender 2 (Series)" : "Contender 2 (Movie)"}
                    mediaType={mediaType}
                    selectedItem={slot2Draft}
                    excludeId={slot1Draft?.id}
                    onSelect={handleDraftSelect2}
                    onClear={() => setSlot2Draft(null)}
                    posterUrl={posterUrl}
                    placeholder={`Search second ${mediaType === "tv" ? "series" : "movie"}...`}
                />
            </div>

            {featured.length > 0 && (
                <div className="featuredMatchups">
                    <h3>Featured Matchups</h3>
                    <div className="matchupsGrid">
                        {featured.map((m) => (
                            <button
                                type="button"
                                key={`${m.id1}-${m.id2}`}
                                className="matchupCard"
                                onClick={() => onSelectPair(m.id1, m.id2)}
                            >
                                <span className="matchupTag">{m.tag}</span>
                                <div className="matchupTitles">
                                    <span>{m.title1}</span>
                                    <span className="miniVs">VS</span>
                                    <span>{m.title2}</span>
                                </div>
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {trending.length > 0 && (
                <div className="trendingQuickPicks">
                    <h3>
                        {slot1Draft
                            ? `Pick a Challenger for "${slot1Draft.title || slot1Draft.name}"`
                            : "Trending This Week — Quick Start"}
                    </h3>
                    <div className="trendingGrid">
                        {trending.map((item) => {
                            const isSelected = slot1Draft?.id === item.id;
                            return (
                                <button
                                    type="button"
                                    key={item.id}
                                    className={`trendingPickCard ${isSelected ? "selected" : ""}`}
                                    onClick={() => handleTrendingClick(item)}
                                >
                                    <div className="pickPoster">
                                        <Img
                                            src={
                                                item.poster_path
                                                    ? posterUrl + item.poster_path
                                                    : PosterFallback
                                            }
                                        />
                                    </div>
                                    <div className="pickTitle">{item.title || item.name}</div>
                                    {item.vote_average > 0 && (
                                        <div className="pickRating">★ {item.vote_average.toFixed(1)}</div>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
};

export default ComparisonSelector;
