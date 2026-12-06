import React, { useEffect, useState } from "react";
import ContentWrapper from "../../components/contentWrapper/ContentWrapper";
import Carousel from "../../components/carousel/Carousel";
import {
  fetchDataFromApi,
  getFallbackResults,
  getSimilarityResults,
  getMoviesByPerson,
} from "../../utils/api";
import { playlistStorage } from "../../utils/playlistStorage";
import {
  parseSmartQuery,
  applyNegativeFilters,
} from "../../utils/smartPlaylistParser";
import "./style.scss";

const SUGGESTIONS = [
  "shows like money heist",
  "horror movies 2024",
  "cozy romances for weekend",
  "mind-bending sci-fi",
  "korean thrillers",
  "Christopher Nolan movies",
  "hidden gems from 2020s",
  "feel-good movies",
  "dark psychological thrillers",
  "visually stunning films",
  "underrated sci-fi",
  "family-friendly adventures",
];

const AIPlaylists = () => {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [mediaType, setMediaType] = useState("movie");
  const [savedPlaylists, setSavedPlaylists] = useState([]);
  const [showSavedPlaylists, setShowSavedPlaylists] = useState(false);
  const [saveDialog, setSaveDialog] = useState({ show: false, name: "" });
  const [playlistTitle, setPlaylistTitle] = useState(
    "Sample Playlist: Horror Movies 2024",
  );
  const pageTitle = "Smart Playlists";

  const runSearch = async (q) => {
    setLoading(true);
    setResults([]);

    try {
      console.log("[SMART PLAYLIST] Parsing query:", q);
      let parsed = await parseSmartQuery(q);

      parsed = applyNegativeFilters(parsed);

      console.log("[SMART PLAYLIST] Parsed result:", parsed);

      const mt = parsed.mediaType;
      setMediaType(mt);

      let data = null;

      if (parsed.person && parsed.personId) {
        console.log(
          `[SMART PLAYLIST] Searching by person: ${parsed.person} (${parsed.crewRole || "director"})`,
        );

        if (parsed.crewRole === "director" || parsed.crewRole === "producer") {
          data = await getMoviesByPerson(
            parsed.person,
            mt,
            "popularity",
            "director",
          );
        } else if (
          parsed.crewRole === "director of photography" ||
          parsed.crewRole === "original music composer" ||
          parsed.crewRole === "screenplay"
        ) {
          const endpoint = mt === "tv" ? "/discover/tv" : "/discover/movie";
          data = await fetchDataFromApi(endpoint, {
            with_crew: parsed.personId,
            sort_by: "vote_average.desc",
            "vote_count.gte": 50,
            page: 1,
          });
        } else {
          const endpoint = mt === "tv" ? "/discover/tv" : "/discover/movie";
          data = await fetchDataFromApi(endpoint, {
            with_cast: parsed.personId,
            sort_by: "popularity.desc",
            page: 1,
          });
        }
      }
      else if (parsed.isSimilarity && parsed.similarTitles.length > 0) {
        console.log(
          "[SMART PLAYLIST] Similarity search for:",
          parsed.similarTitles,
        );
        data = await getSimilarityResults(parsed.similarTitles, mt);
      }
      else {
        console.log(
          "[SMART PLAYLIST] Discover search with params:",
          parsed.tmdbParams,
        );
        const endpoint = mt === "tv" ? "/discover/tv" : "/discover/movie";
        data = await fetchDataFromApi(endpoint, {
          ...parsed.tmdbParams,
          page: 1,
        });

        if (!data || (data.results || []).length < 6) {
          console.log("[SMART PLAYLIST] Few results, trying search API");
          const searchEndpoint = mt === "tv" ? "/search/tv" : "/search/movie";
          const searchData = await fetchDataFromApi(searchEndpoint, {
            query: q,
            page: 1,
          });
          if (searchData?.results?.length) {
            data = searchData;
          }
        }
      }

      if (!data || !data.results || data.results.length === 0) {
        console.log("[SMART PLAYLIST] No results, using fallback");
        const fb = await getFallbackResults(q, mt);
        data = fb;
      }

      const items = (data?.results || []).slice(0, 20);
      if (items.length > 0) {
        console.log(`[SMART PLAYLIST] Found ${items.length} results`);
        setResults(items.map((i) => ({ ...i, media_type: mt })));
        setPlaylistTitle(
          q ? `Playlist: ${q}` : "Sample Playlist: Horror Movies 2024",
        );
      } else {
        console.log("[SMART PLAYLIST] No items found, loading default");
        runSearch("horror movies 2024");
        setPlaylistTitle("Sample Playlist: Horror Movies 2024");
      }
    } catch (e) {
      console.error("[SMART PLAYLIST] Search error:", e);
      runSearch("horror movies 2024");
      setPlaylistTitle("Sample Playlist: Horror Movies 2024");
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = () => {
    if (!query.trim()) return;
    runSearch(query.trim());
  };

  const loadSavedPlaylists = () => {
    try {
      const playlists = playlistStorage.getAllPlaylists();
      setSavedPlaylists(playlists);
    } catch (error) {
      console.error("Failed to load playlists:", error);
    }
  };

  const saveCurrentPlaylist = (name) => {
    if (!results.length) return;

    try {
      const saved = playlistStorage.savePlaylist(
        name,
        results,
        query,
        mediaType,
      );
      setSaveDialog({ show: false, name: "" });
      loadSavedPlaylists();
    } catch (err) {
      console.error("Failed to save playlist:", err);
    }
  };

  const loadPlaylist = (playlist) => {
    try {
      setResults(playlist.items);
      setQuery(playlist.query);
      setMediaType(playlist.mediaType);
      setShowSavedPlaylists(false);
      setPlaylistTitle(`Playlist: ${playlist.query}`);
    } catch (error) {
      console.error("Failed to load playlist:", error);
    }
  };

  const deletePlaylist = (id) => {
    try {
      if (playlistStorage.deletePlaylist(id)) {
        loadSavedPlaylists();
      }
    } catch (error) {
      console.error("Failed to delete playlist:", error);
    }
  };

  useEffect(() => {
    runSearch("horror movies 2024");
    loadSavedPlaylists();
  }, []);

  return (
    <div className="aiPlaylistsPage">
      <ContentWrapper>
        <div className="pageHeader">
          <h1 className="pageTitle">{pageTitle}</h1>
          <div className="searchBar">
            <input
              type="text"
              placeholder="Try: 'hidden gems from 2020s', 'dark psychological thrillers', 'feel-good movies'"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyUp={(e) => e.key === "Enter" && onSubmit()}
            />
            <button onClick={onSubmit} disabled={!query.trim()}>
              {loading ? (
                <svg
                  className="button-spinner"
                  viewBox="0 0 20 20"
                  width="20"
                  height="20"
                >
                  <circle
                    cx="10"
                    cy="10"
                    r="8"
                    stroke="currentColor"
                    strokeWidth="2"
                    fill="none"
                  />
                </svg>
              ) : (
                "Create"
              )}
            </button>
            <button
              className="save-btn"
              onClick={() =>
                setSaveDialog({ show: true, name: query || "My Playlist" })
              }
              disabled={!query.trim() || !results.length}
            >
              💾 Save
            </button>
            <button
              className="saved-btn"
              onClick={() => setShowSavedPlaylists(!showSavedPlaylists)}
            >
              📂 Saved ({savedPlaylists.length})
            </button>
          </div>

          <div className="suggestion-chips">
            {SUGGESTIONS.map((suggestion, idx) => (
              <button
                key={idx}
                className="suggestion-chip"
                onClick={() => {
                  setQuery(suggestion);
                  runSearch(suggestion);
                }}
              >
                {suggestion}
              </button>
            ))}
          </div>

          {saveDialog.show && (
            <div className="save-dialog-overlay">
              <div className="save-dialog">
                <h3>Save Playlist</h3>
                <input
                  type="text"
                  placeholder="Enter playlist name"
                  value={saveDialog.name}
                  onChange={(e) =>
                    setSaveDialog({ ...saveDialog, name: e.target.value })
                  }
                  onKeyUp={(e) =>
                    e.key === "Enter" && saveCurrentPlaylist(saveDialog.name)
                  }
                />
                <div className="dialog-buttons">
                  <button
                    onClick={() => setSaveDialog({ show: false, name: "" })}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => saveCurrentPlaylist(saveDialog.name)}
                    disabled={!saveDialog.name.trim()}
                  >
                    Save
                  </button>
                </div>
              </div>
            </div>
          )}

          {showSavedPlaylists && (
            <div className="saved-playlists-section">
              <h3>Your Saved Playlists</h3>
              {savedPlaylists.length === 0 ? (
                <p>No saved playlists yet. Create and save one!</p>
              ) : (
                <div className="saved-playlists-grid">
                  {savedPlaylists.map((playlist) => (
                    <div key={playlist.id} className="saved-playlist-card">
                      <div className="playlist-info">
                        <h4>{playlist.name}</h4>
                        <p>{playlist.query}</p>
                        <small>
                          {playlist.items.length} items • {playlist.mediaType} •
                          {new Date(playlist.createdAt).toLocaleDateString()}
                        </small>
                      </div>
                      <div className="playlist-actions">
                        <button
                          onClick={() => loadPlaylist(playlist)}
                          className="load-btn"
                        >
                          Load
                        </button>
                        <button
                          onClick={() => deletePlaylist(playlist.id)}
                          className="delete-btn"
                        >
                          🗑️
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </ContentWrapper>

      <div className="carouselSection">
        <ContentWrapper>
          <div className="carouselTitle">{playlistTitle}</div>
        </ContentWrapper>
        <Carousel data={results} loading={loading} endpoint={mediaType} />
      </div>
    </div>
  );
};

export default AIPlaylists;
