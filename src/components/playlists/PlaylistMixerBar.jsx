import React from "react";
import "./playlists.scss";

const MOODS = [
  { id: "", label: "Any Mood" },
  { id: "feel-good", label: "Feel-Good" },
  { id: "mind-bending", label: "Mind-Bending" },
  { id: "dark", label: "Dark & Gritty" },
  { id: "cozy", label: "Cozy" },
  { id: "suspenseful", label: "Suspenseful" },
  { id: "emotional", label: "Emotional" },
];

const ERAS = [
  { id: "all", label: "Any Era" },
  { id: "2020s", label: "2020s" },
  { id: "2010s", label: "2010s" },
  { id: "2000s", label: "2000s" },
  { id: "1990s", label: "90s" },
  { id: "classic", label: "Classics" },
];

const RUNTIMES = [
  { id: "all", label: "Any Length" },
  { id: "short", label: "Quick (<100m)" },
  { id: "medium", label: "Feature (100–140m)" },
  { id: "epic", label: "Epic (140m+)" },
];

const PROVIDERS = [
  { id: "", label: "All Platforms" },
  { id: "8", label: "Netflix" },
  { id: "9", label: "Prime Video" },
  { id: "337", label: "Disney+" },
  { id: "1899", label: "Max" },
  { id: "350", label: "Apple TV+" },
];

const PlaylistMixerBar = ({
  mixer,
  onChangeMixer,
  onApplyMixer,
  onResetMixer,
  isExpanded,
  onToggleExpand,
}) => {
  if (!mixer) return null;

  const hasActiveFilters =
    mixer.mood !== "" ||
    mixer.era !== "all" ||
    mixer.runtime !== "all" ||
    mixer.providerId !== "";

  return (
    <div className="playlistMixerWrap">
      <div className="mixerTopBar">
        <div className="mediaModeSwitch" role="group" aria-label="Media type">
          {[
            { id: "movie", label: "🎬 Movies" },
            { id: "tv", label: "📺 Series" },
            { id: "mixed", label: "✨ Mixed" },
          ].map((m) => (
            <button
              type="button"
              key={m.id}
              className={`modeBtn ${mixer.mediaType === m.id ? "active" : ""}`}
              onClick={() => {
                const updated = {
                  ...mixer,
                  mediaType: m.id,
                  runtime: m.id === "tv" ? "all" : mixer.runtime,
                };
                onChangeMixer(updated);
                onApplyMixer(updated);
              }}
            >
              {m.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className={`mixerToggleBtn ${isExpanded || hasActiveFilters ? "active" : ""}`}
          onClick={onToggleExpand}
        >
          🎛️ Smart Mixer {hasActiveFilters ? "• Active" : ""}
        </button>
      </div>

      {isExpanded && (
        <div className="mixerPanel">
          <div className="mixerGroup">
            <label>Mood &amp; Vibe</label>
            <div className="mixerPills">
              {MOODS.map((m) => (
                <button
                  type="button"
                  key={m.id || "any"}
                  className={`mixerPill ${mixer.mood === m.id ? "active" : ""}`}
                  onClick={() => onChangeMixer({ ...mixer, mood: m.id })}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mixerSelectsGrid">
            <div className="mixerSelectItem">
              <label htmlFor="mixer-era">Era</label>
              <select
                id="mixer-era"
                value={mixer.era}
                onChange={(e) => onChangeMixer({ ...mixer, era: e.target.value })}
              >
                {ERAS.map((era) => (
                  <option key={era.id} value={era.id}>
                    {era.label}
                  </option>
                ))}
              </select>
            </div>

            {mixer.mediaType !== "tv" && (
              <div className="mixerSelectItem">
                <label htmlFor="mixer-runtime">Runtime</label>
                <select
                  id="mixer-runtime"
                  value={mixer.runtime}
                  onChange={(e) =>
                    onChangeMixer({ ...mixer, runtime: e.target.value })
                  }
                >
                  {RUNTIMES.map((rt) => (
                    <option key={rt.id} value={rt.id}>
                      {rt.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="mixerSelectItem">
              <label htmlFor="mixer-provider">Streaming On</label>
              <select
                id="mixer-provider"
                value={mixer.providerId}
                onChange={(e) =>
                  onChangeMixer({ ...mixer, providerId: e.target.value })
                }
              >
                {PROVIDERS.map((p) => (
                  <option key={p.id || "all"} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mixerActions">
            {hasActiveFilters && (
              <button
                type="button"
                className="mixerResetBtn"
                onClick={onResetMixer}
              >
                Reset Filters
              </button>
            )}
            <button
              type="button"
              className="mixerApplyBtn"
              onClick={() => onApplyMixer(mixer)}
            >
              Generate Mixed Playlist
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default PlaylistMixerBar;
