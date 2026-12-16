import React, { useState } from "react";
import {
  LIVE_ONLINE_PLAYLISTS,
  PREBUILT_PLAYLISTS,
} from "../../utils/smartPlaylistParser";
import "./playlists.scss";

const CuratedPlaylistsShelf = ({
  activePresetId,
  onSelectLivePlaylist,
  onSelectPrebuiltPlaylist,
}) => {
  const [activeTab, setActiveTab] = useState("live");

  return (
    <div className="curatedShelfSection">
      <div className="shelfHeader">
        <div className="shelfTabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "live"}
            className={`shelfTab ${activeTab === "live" ? "active" : ""}`}
            onClick={() => setActiveTab("live")}
          >
            🌐 Live Online
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "movie"}
            className={`shelfTab ${activeTab === "movie" ? "active" : ""}`}
            onClick={() => setActiveTab("movie")}
          >
            🎬 Movie Playlists
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "tv"}
            className={`shelfTab ${activeTab === "tv" ? "active" : ""}`}
            onClick={() => setActiveTab("tv")}
          >
            📺 Series Playlists
          </button>
        </div>
      </div>

      {activeTab === "live" && (
        <div className="curatedCardsGrid">
          {LIVE_ONLINE_PLAYLISTS.slice(0, 5).map((pl) => (
            <button
              type="button"
              key={pl.id}
              className={`curatedCard ${activePresetId === pl.id ? "active" : ""}`}
              onClick={() => onSelectLivePlaylist(pl)}
            >
              <span className="curatedBadge curatedBadge--live">{pl.badge}</span>
              <div className="curatedTitle">{pl.title}</div>
              <div className="curatedSub">{pl.subtitle}</div>
            </button>
          ))}
        </div>
      )}

      {activeTab === "movie" && (
        <div className="curatedCardsGrid">
          {PREBUILT_PLAYLISTS.movie.slice(0, 5).map((pl) => (
            <button
              type="button"
              key={pl.id}
              className={`curatedCard ${activePresetId === pl.id ? "active" : ""}`}
              onClick={() => onSelectPrebuiltPlaylist(pl, "movie")}
            >
              <span className="curatedBadge">{pl.tag}</span>
              <div className="curatedTitle">{pl.title}</div>
              <div className="curatedSub">Movie Collection</div>
            </button>
          ))}
        </div>
      )}

      {activeTab === "tv" && (
        <div className="curatedCardsGrid">
          {PREBUILT_PLAYLISTS.tv.slice(0, 5).map((pl) => (
            <button
              type="button"
              key={pl.id}
              className={`curatedCard ${activePresetId === pl.id ? "active" : ""}`}
              onClick={() => onSelectPrebuiltPlaylist(pl, "tv")}
            >
              <span className="curatedBadge curatedBadge--tv">{pl.tag}</span>
              <div className="curatedTitle">{pl.title}</div>
              <div className="curatedSub">Series Collection</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default CuratedPlaylistsShelf;
