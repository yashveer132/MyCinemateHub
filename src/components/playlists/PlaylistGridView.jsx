import React from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import Img from "../lazyLoadImage/Img";
import Carousel from "../carousel/Carousel";
import PosterFallback from "../../assets/no-poster.png";
import formatDate from "../../utils/formatDate";
import "./playlists.scss";

const PlaylistGridView = ({
  items,
  loading,
  mediaType,
  viewMode,
  onChangeViewMode,
  sortMode,
  onChangeSortMode,
  onShuffle,
  onRemoveItem,
}) => {
  const navigate = useNavigate();
  const { url } = useSelector((state) => state.home);
  const posterUrl = url?.poster || "https://image.tmdb.org/t/p/w500";

  return (
    <div className="playlistContentSection">
      <div className="playlistControlsBar">
        <div className="sortPills">
          {[
            { id: "curated", label: "Curated" },
            { id: "rating", label: "★ Highest Rated" },
            { id: "newest", label: "Newest" },
          ].map((s) => (
            <button
              type="button"
              key={s.id}
              className={`ctrlPill ${sortMode === s.id ? "active" : ""}`}
              onClick={() => onChangeSortMode(s.id)}
            >
              {s.label}
            </button>
          ))}
          <button type="button" className="ctrlPill" onClick={onShuffle}>
            🔀 Shuffle
          </button>
        </div>

        <div className="viewToggle">
          <button
            type="button"
            className={`ctrlPill ${viewMode === "carousel" ? "active" : ""}`}
            onClick={() => onChangeViewMode("carousel")}
          >
            ▤ Carousel
          </button>
          <button
            type="button"
            className={`ctrlPill ${viewMode === "grid" ? "active" : ""}`}
            onClick={() => onChangeViewMode("grid")}
          >
            ▦ Queue Grid
          </button>
        </div>
      </div>

      {viewMode === "carousel" ? (
        <Carousel
          data={items}
          loading={loading}
          endpoint={mediaType === "mixed" ? "movie" : mediaType}
        />
      ) : (
        <div className="playlistCardsGrid">
          {loading
            ? Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="plCardSkeleton skeleton" />
              ))
            : Array.isArray(items) && items.length > 0
              ? items.map((item, idx) => {
                const mt = item.media_type || (mediaType === "tv" ? "tv" : "movie");
                const title = item.title || item.name;
                const date = item.release_date || item.first_air_date;
                return (
                  <div key={`${mt}-${item.id}`} className="plCard">
                    <div
                      className="plPosterWrap"
                      onClick={() => navigate(`/${mt}/${item.id}`)}
                    >
                      <Img
                        src={
                          item.poster_path
                            ? posterUrl + item.poster_path
                            : PosterFallback
                        }
                      />
                      <span className="plRank">#{idx + 1}</span>
                      <span className="plTypeBadge">
                        {mt === "tv" ? "SERIES" : "MOVIE"}
                      </span>
                      {item.vote_average > 0 && (
                        <span className="plRatingBadge">
                          ★ {item.vote_average.toFixed(1)}
                        </span>
                      )}
                    </div>

                    <div className="plCardBody">
                      <h4
                        title={title}
                        onClick={() => navigate(`/${mt}/${item.id}`)}
                      >
                        {title}
                      </h4>
                      <span className="plDate">
                        {date ? formatDate(date) : "Release unknown"}
                      </span>

                      <div className="plCardActions">
                        <button
                          type="button"
                          className="plActBtn"
                          onClick={() =>
                            navigate(
                              mt === "tv"
                                ? `/series-comparison?series1=${item.id}`
                                : `/compare?movie1=${item.id}`,
                            )
                          }
                          title="Compare this title"
                        >
                          ⚖️ Compare
                        </button>
                        <button
                          type="button"
                          className="plActBtn plActBtn--remove"
                          onClick={() => onRemoveItem(item.id, mt)}
                          title="Remove from playlist"
                          aria-label={`Remove ${title}`}
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
              : (
                <div className="emptyPlaylistState" style={{ gridColumn: "1 / -1", textAlign: "center", padding: "32px 16px", color: "rgba(255,255,255,0.65)" }}>
                  No titles match your current playlist filters.
                </div>
              )}
        </div>
      )}
    </div>
  );
};

export default PlaylistGridView;
