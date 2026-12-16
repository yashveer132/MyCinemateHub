import React, { useState, useMemo, useEffect } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import Img from "../lazyLoadImage/Img";
import PosterFallback from "../../assets/no-poster.png";
import formatDate from "../../utils/formatDate";
import "./playlists.scss";

const PlaylistAnalyticsBar = ({ items, playlistTitle }) => {
  const navigate = useNavigate();
  const { genres, url } = useSelector((state) => state.home);
  const posterUrl = url?.poster || "https://image.tmdb.org/t/p/w500";
  const [spotlight, setSpotlight] = useState(null);
  const [copiedType, setCopiedType] = useState(null);

  useEffect(() => {
    setSpotlight(null);
  }, [items, playlistTitle]);

  const stats = useMemo(() => {
    if (!items?.length) return null;
    const movieCount = items.filter((i) => (i.media_type || "movie") === "movie").length;
    const tvCount = items.filter((i) => i.media_type === "tv").length;

    const rated = items.filter((i) => i.vote_average > 0);
    const avgRating =
      rated.length > 0
        ? (
            rated.reduce((sum, i) => sum + i.vote_average, 0) / rated.length
          ).toFixed(1)
        : "N/A";

    const genreCounts = new Map();
    items.forEach((item) => {
      (item.genre_ids || []).forEach((gid) => {
        const gName = genres?.[gid]?.name;
        if (gName) {
          genreCounts.set(gName, (genreCounts.get(gName) || 0) + 1);
        }
      });
    });

    const topGenres = Array.from(genreCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([name]) => name);

    return {
      total: items.length,
      movieCount,
      tvCount,
      avgRating,
      topGenres,
    };
  }, [items, genres]);

  if (!stats) return null;

  const handleSpinPick = () => {
    const idx = Math.floor(Math.random() * items.length);
    setSpotlight(items[idx]);
  };

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedType("share");
      setTimeout(() => setCopiedType(null), 2000);
    } catch {
      setCopiedType(null);
    }
  };

  const handleExportList = async () => {
    const lines = items.map((item, idx) => {
      const title = item.title || item.name;
      const date = item.release_date || item.first_air_date;
      const year = date ? new Date(date).getFullYear() : "";
      const rating = item.vote_average ? `★ ${item.vote_average.toFixed(1)}` : "";
      return `${idx + 1}. ${title}${year ? ` (${year})` : ""} ${rating}`.trim();
    });
    const text = `${playlistTitle}\n\n${lines.join("\n")}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType("export");
      setTimeout(() => setCopiedType(null), 2000);
    } catch {
      setCopiedType(null);
    }
  };

  return (
    <div className="playlistAnalyticsWrap">
      <div className="analyticsBar">
        <div className="analyticsStats">
          <div className="aStat">
            <span className="aLabel">Titles</span>
            <span className="aVal">{stats.total}</span>
          </div>
          {stats.movieCount > 0 && stats.tvCount > 0 && (
            <div className="aStat">
              <span className="aLabel">Mix</span>
              <span className="aVal">
                {stats.movieCount} Movies • {stats.tvCount} Series
              </span>
            </div>
          )}
          <div className="aStat">
            <span className="aLabel">Avg Rating</span>
            <span className="aVal aVal--gold">★ {stats.avgRating}</span>
          </div>
          {stats.topGenres.length > 0 && (
            <div className="aStat aStat--genres">
              <span className="aLabel">Top Vibes</span>
              <span className="aVal">{stats.topGenres.join(" • ")}</span>
            </div>
          )}
        </div>

        <div className="analyticsActions">
          <button
            type="button"
            className="aBtn aBtn--spin"
            onClick={handleSpinPick}
          >
            🎲 Spin Tonight&apos;s Pick
          </button>
          <button type="button" className="aBtn" onClick={handleCopyShare}>
            {copiedType === "share" ? "✓ Link Copied" : "🔗 Share"}
          </button>
          <button type="button" className="aBtn" onClick={handleExportList}>
            {copiedType === "export" ? "✓ List Copied" : "📋 Export"}
          </button>
        </div>
      </div>

      {spotlight && (
        <div className="spotlightPickCard">
          <div className="spotlightPoster">
            <Img
              src={
                spotlight.poster_path
                  ? posterUrl + spotlight.poster_path
                  : PosterFallback
              }
            />
          </div>
          <div className="spotlightBody">
            <span className="spotlightTag">🎲 Tonight&apos;s Random Pick</span>
            <h4>{spotlight.title || spotlight.name}</h4>
            <div className="spotlightMeta">
              <span>
                {formatDate(
                  spotlight.release_date || spotlight.first_air_date,
                )}
              </span>
              {spotlight.vote_average > 0 && (
                <span className="gold">★ {spotlight.vote_average.toFixed(1)}</span>
              )}
              <span className="typeTag">
                {spotlight.media_type === "tv" ? "TV SERIES" : "MOVIE"}
              </span>
            </div>
            {spotlight.overview && (
              <p className="spotlightOverview">{spotlight.overview}</p>
            )}
            <div className="spotlightBtns">
              <button
                type="button"
                className="sBtn sBtn--primary"
                onClick={() =>
                  navigate(`/${spotlight.media_type || "movie"}/${spotlight.id}`)
                }
              >
                View Details
              </button>
              <button
                type="button"
                className="sBtn"
                onClick={() =>
                  navigate(
                    spotlight.media_type === "tv"
                      ? `/series-comparison?series1=${spotlight.id}`
                      : `/compare?movie1=${spotlight.id}`,
                  )
                }
              >
                ⚖️ Compare
              </button>
              <button
                type="button"
                className="sBtn sBtn--ghost"
                onClick={handleSpinPick}
              >
                ↻ Spin Again
              </button>
              <button
                type="button"
                className="sBtn sBtn--ghost"
                onClick={() => setSpotlight(null)}
              >
                ✕ Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PlaylistAnalyticsBar;
