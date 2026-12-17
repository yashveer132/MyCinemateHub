import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useSearchParams, useLocation, useNavigate } from "react-router-dom";
import ContentWrapper from "../../components/contentWrapper/ContentWrapper";
import CuratedPlaylistsShelf from "../../components/playlists/CuratedPlaylistsShelf";
import PlaylistMixerBar from "../../components/playlists/PlaylistMixerBar";
import PlaylistAnalyticsBar from "../../components/playlists/PlaylistAnalyticsBar";
import PlaylistGridView from "../../components/playlists/PlaylistGridView";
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
  tryCachedAiFallback,
  LIVE_ONLINE_PLAYLISTS,
} from "../../utils/smartPlaylistParser";
import "./style.scss";

const DEFAULT_MIXER = {
  mediaType: "mixed",
  mood: "",
  era: "all",
  runtime: "all",
  providerId: "",
};

const AIPlaylists = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const incomingState = location.state;
  const [query, setQuery] = useState(
    incomingState?.query || searchParams.get("q") || "",
  );
  const [mixer, setMixer] = useState({
    ...DEFAULT_MIXER,
    mediaType:
      incomingState?.mediaType || searchParams.get("type") || "mixed",
  });
  const [mixerExpanded, setMixerExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [mediaType, setMediaType] = useState(
    searchParams.get("type") || "mixed",
  );
  const [sourceLabel, setSourceLabel] = useState("⚡ Instant • 0 AI calls");
  const [activePresetId, setActivePresetId] = useState("trending_all_week");
  const [playlistTitle, setPlaylistTitle] = useState(
    "Trending This Week (Movies & TV)",
  );
  const [viewMode, setViewMode] = useState("carousel");
  const [sortMode, setSortMode] = useState("curated");
  const [savedPlaylists, setSavedPlaylists] = useState([]);
  const [showSavedPlaylists, setShowSavedPlaylists] = useState(false);
  const [saveDialog, setSaveDialog] = useState({
    show: false,
    name: "",
    error: "",
  });
  const [saveNotice, setSaveNotice] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const requestIdRef = useRef(0);

  const loadSavedPlaylists = useCallback(() => {
    try {
      setSavedPlaylists(playlistStorage.getAllPlaylists());
    } catch {
      setSavedPlaylists([]);
    }
  }, []);

  const fetchForSingleType = async (parsed, mt, rawQuery) => {
    let data = null;

    if (parsed.person && parsed.personId) {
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
    } else if (parsed.isSimilarity && parsed.similarTitles.length > 0) {
      data = await getSimilarityResults(parsed.similarTitles, mt);
    } else {
      const endpoint = mt === "tv" ? "/discover/tv" : "/discover/movie";
      data = await fetchDataFromApi(endpoint, {
        ...parsed.tmdbParams,
        page: 1,
      });

      if ((!data || (data.results || []).length < 6) && rawQuery) {
        const searchEndpoint = mt === "tv" ? "/search/tv" : "/search/movie";
        const searchData = await fetchDataFromApi(searchEndpoint, {
          query: rawQuery,
          page: 1,
        });
        if (searchData?.results?.length) {
          data = searchData;
        }
      }
    }

    return (data?.results || []).map((item) => ({ ...item, media_type: mt }));
  };

  const runLivePlaylist = useCallback(
    async (livePl) => {
      const reqId = ++requestIdRef.current;
      setLoading(true);
      setErrorMsg("");
      setActivePresetId(livePl.id);
      setSortMode("curated");
      setShowSavedPlaylists(false);

      try {
        const res = await fetchDataFromApi(livePl.endpoint, { page: 1 });
        if (reqId !== requestIdRef.current) return;
        const items = (res?.results || [])
          .filter((i) => i.media_type !== "person")
          .slice(0, 20)
          .map((i) => ({
            ...i,
            media_type:
              i.media_type ||
              (livePl.mediaType === "tv" ? "tv" : "movie"),
          }));

        setResults(items);
        setMediaType(livePl.mediaType);
        setPlaylistTitle(livePl.title);
        setSourceLabel("🌐 Live TMDB Feed • 0 AI calls");
        if (items.length === 0) {
          setErrorMsg("No live items returned right now. Please try another playlist.");
        }
      } catch {
        if (reqId !== requestIdRef.current) return;
        setResults([]);
        setErrorMsg("Unable to load live playlist right now.");
      } finally {
        if (reqId === requestIdRef.current) {
          setLoading(false);
        }
      }
    },
    [],
  );

  const runSearch = useCallback(
    async (rawQ, mixerState = mixer, presetTitle = null, presetId = null) => {
      const reqId = ++requestIdRef.current;
      const trimmed = (rawQ || "").trim();
      setLoading(true);
      setErrorMsg("");
      setActivePresetId(presetId);
      setSortMode("curated");
      setShowSavedPlaylists(false);

      try {
        let parsed = await parseSmartQuery(trimmed, mixerState);
        parsed = applyNegativeFilters(parsed);

        const isMixed =
          mixerState.mediaType === "mixed" &&
          !parsed.explicitMediaType &&
          !parsed.person;
        const targetMt = isMixed ? "mixed" : parsed.mediaType;
        setMediaType(targetMt);

        let items = [];
        let usedSource = "⚡ Instant • 0 AI calls";

        if (trimmed && !parsed.hasDeterministicIntent) {
          const aiFallback = await tryCachedAiFallback(trimmed);
          if (aiFallback?.aiParams) {
            const ap = aiFallback.aiParams;
            const aiMt =
              ap.mediaType === "tv"
                ? "tv"
                : ap.mediaType === "movie"
                  ? "movie"
                  : mixerState.mediaType === "tv"
                    ? "tv"
                    : mixerState.mediaType === "movie"
                      ? "movie"
                      : "mixed";

            if (ap.person) {
              const pMt = aiMt === "mixed" ? "movie" : aiMt;
              const pData = await getMoviesByPerson(
                ap.person,
                pMt,
                ap.sort === "rating" ? "rating" : "popularity",
                ap.role === "actor" ? "actor" : "director",
              );
              items = (pData?.results || []).map((i) => ({ ...i, media_type: pMt }));
              setMediaType(pMt);
              usedSource = "✨ AI Smart Search";
            } else if (ap.isSimilarity && ap.similarTitles?.length) {
              const simData = await getSimilarityResults(ap.similarTitles, aiMt);
              items = (simData?.results || []).map((i) => ({
                ...i,
                media_type: i.media_type || (aiMt === "tv" ? "tv" : "movie"),
              }));
              setMediaType(aiMt);
              usedSource = "✨ AI Smart Search";
            } else if (aiMt === "mixed" && aiFallback.tmdbParams) {
              const [mData, tData] = await Promise.all([
                fetchDataFromApi("/discover/movie", { ...aiFallback.tmdbParams, page: 1 }),
                fetchDataFromApi("/discover/tv", { ...aiFallback.tmdbParams, page: 1 }),
              ]);
              const mList = (mData?.results || []).map((i) => ({ ...i, media_type: "movie" }));
              const tList = (tData?.results || []).map((i) => ({ ...i, media_type: "tv" }));
              const merged = [];
              const maxLen = Math.max(mList.length, tList.length);
              for (let i = 0; i < maxLen && merged.length < 20; i++) {
                if (mList[i]) merged.push(mList[i]);
                if (tList[i] && merged.length < 20) merged.push(tList[i]);
              }
              if (merged.length) {
                items = merged;
                setMediaType("mixed");
                usedSource = "✨ AI Smart Search";
              }
            } else if (aiFallback.tmdbParams) {
              const endpoint = aiMt === "tv" ? "/discover/tv" : "/discover/movie";
              const aiData = await fetchDataFromApi(endpoint, {
                ...aiFallback.tmdbParams,
                page: 1,
              });
              if (aiData?.results?.length) {
                items = aiData.results.map((i) => ({ ...i, media_type: aiMt }));
                setMediaType(aiMt);
                usedSource = "✨ AI Smart Search";
              }
            }
          }
        }

        if (items.length === 0) {
          if (parsed.isSimilarity && parsed.similarTitles.length > 0 && isMixed) {
            const simData = await getSimilarityResults(parsed.similarTitles, "mixed");
            items = (simData?.results || []).map((i) => ({
              ...i,
              media_type: i.media_type || "movie",
            }));
          } else if (isMixed) {
            const [movieParsed, tvParsed] = await Promise.all([
              parseSmartQuery(trimmed, { ...mixerState, mediaType: "movie" }),
              parseSmartQuery(trimmed, { ...mixerState, mediaType: "tv" }),
            ]);
            const [movies, shows] = await Promise.all([
              fetchForSingleType(applyNegativeFilters(movieParsed), "movie", trimmed),
              fetchForSingleType(applyNegativeFilters(tvParsed), "tv", trimmed),
            ]);
            const merged = [];
            const maxLen = Math.max(movies.length, shows.length);
            for (let i = 0; i < maxLen && merged.length < 20; i++) {
              if (movies[i]) merged.push(movies[i]);
              if (shows[i] && merged.length < 20) merged.push(shows[i]);
            }
            items = merged;
          } else {
            items = await fetchForSingleType(parsed, parsed.mediaType, trimmed);
          }
        }

        if (items.length < 4 && trimmed && usedSource === "⚡ Instant • 0 AI calls") {
          const aiFallback = await tryCachedAiFallback(trimmed);
          if (aiFallback?.tmdbParams) {
            const aiMt =
              aiFallback.aiParams?.mediaType === "tv" ? "tv" : "movie";
            const endpoint = aiMt === "tv" ? "/discover/tv" : "/discover/movie";
            const aiData = await fetchDataFromApi(endpoint, {
              ...aiFallback.tmdbParams,
              page: 1,
            });
            if (aiData?.results?.length) {
              items = aiData.results.map((i) => ({ ...i, media_type: aiMt }));
              setMediaType(aiMt);
              usedSource = "✨ AI Smart Search";
            }
          }
        }

        if (items.length === 0 && trimmed) {
          if (targetMt === "mixed") {
            const [fbM, fbT] = await Promise.all([
              getFallbackResults(trimmed, "movie"),
              getFallbackResults(trimmed, "tv"),
            ]);
            const mList = (fbM?.results || []).map((i) => ({ ...i, media_type: "movie" }));
            const tList = (fbT?.results || []).map((i) => ({ ...i, media_type: "tv" }));
            const merged = [];
            const maxLen = Math.max(mList.length, tList.length);
            for (let i = 0; i < maxLen && merged.length < 20; i++) {
              if (mList[i]) merged.push(mList[i]);
              if (tList[i] && merged.length < 20) merged.push(tList[i]);
            }
            items = merged;
          } else {
            const fb = await getFallbackResults(trimmed, targetMt);
            items = (fb?.results || []).map((i) => ({
              ...i,
              media_type: i.media_type || targetMt,
            }));
          }
        }

        if (reqId !== requestIdRef.current) return;

        const finalItems = items.slice(0, 20);
        setResults(finalItems);
        setSourceLabel(usedSource);

        if (presetTitle) {
          setPlaylistTitle(presetTitle);
        } else if (trimmed) {
          setPlaylistTitle(`Playlist: ${trimmed}`);
        } else {
          const typeLabel =
            targetMt === "movie"
              ? "Movie"
              : targetMt === "tv"
                ? "Series"
                : "Mixed";
          setPlaylistTitle(`Custom ${typeLabel} Playlist`);
        }

        if (finalItems.length === 0) {
          setErrorMsg(
            "No matches found for this combination. Try relaxing a filter or picking a curated playlist above.",
          );
        }
      } catch {
        if (reqId !== requestIdRef.current) return;
        setResults([]);
        setErrorMsg("Something went wrong while building this playlist.");
      } finally {
        if (reqId === requestIdRef.current) {
          setLoading(false);
        }
      }
    },
    [mixer, setSearchParams],
  );

  useEffect(() => {
    loadSavedPlaylists();
    const statePersonId = incomingState?.personId;
    const stateRole = incomingState?.role;
    const stateQuery = incomingState?.query;
    const stateType = incomingState?.mediaType || "movie";

    if (statePersonId && stateQuery) {
      navigate(location.pathname, { replace: true, state: null });
      const reqId = ++requestIdRef.current;
      const mt = stateType === "tv" ? "tv" : "movie";
      const endpoint = mt === "tv" ? "/discover/tv" : "/discover/movie";
      const params =
        stateRole === "director"
          ? { with_crew: statePersonId, sort_by: "popularity.desc", page: 1 }
          : { with_cast: statePersonId, sort_by: "popularity.desc", page: 1 };
      setLoading(true);
      setMediaType(mt);
      setActivePresetId(null);
      setPlaylistTitle(`Playlist: ${stateQuery}`);
      setSourceLabel("⚡ Instant • 0 AI calls");
      fetchDataFromApi(endpoint, params)
        .then((res) => {
          if (reqId !== requestIdRef.current) return;
          const items = (res?.results || [])
            .slice(0, 20)
            .map((i) => ({ ...i, media_type: mt }));
          setResults(items);
          setLoading(false);
        })
        .catch(() => {
          if (reqId !== requestIdRef.current) return;
          setResults([]);
          setLoading(false);
        });
    } else {
      const initialQ = searchParams.get("q");
      const initialType = searchParams.get("type") || "mixed";
      if (initialQ) {
        runSearch(initialQ, { ...DEFAULT_MIXER, mediaType: initialType });
      } else {
        runLivePlaylist(LIVE_ONLINE_PLAYLISTS[0]);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSubmit = () => {
    if (!query.trim()) return;
    runSearch(query.trim(), mixer);
  };

  const handleSelectPrebuilt = (pl, type) => {
    const nextMixer = { ...mixer, mediaType: type };
    setMixer(nextMixer);
    setQuery(pl.query);
    runSearch(pl.query, nextMixer, pl.title, pl.id);
  };

  const handleApplyMixer = (updatedMixer) => {
    setMixer(updatedMixer);
    runSearch(query.trim(), updatedMixer);
  };

  const handleResetMixer = () => {
    const reset = { ...DEFAULT_MIXER, mediaType: mixer.mediaType };
    setMixer(reset);
    if (query.trim()) {
      runSearch(query.trim(), reset);
    } else {
      runLivePlaylist(LIVE_ONLINE_PLAYLISTS[0]);
    }
  };

  const handleShuffle = () => {
    setSortMode("shuffled");
    setResults((prev) => {
      const copy = [...prev];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    });
  };

  const handleRemoveItem = (id, mt) => {
    setResults((prev) =>
      prev.filter(
        (item) =>
          !(String(item.id) === String(id) && (item.media_type || "movie") === mt),
      ),
    );
  };

  const sortedResults = useMemo(() => {
    if (sortMode === "rating") {
      return [...results].sort(
        (a, b) => (b.vote_average || 0) - (a.vote_average || 0),
      );
    }
    if (sortMode === "newest") {
      return [...results].sort((a, b) => {
        const da = new Date(a.release_date || a.first_air_date || 0).getTime();
        const db = new Date(b.release_date || b.first_air_date || 0).getTime();
        return db - da;
      });
    }
    return results;
  }, [results, sortMode]);

  const saveCurrentPlaylist = (name) => {
    if (!name.trim()) {
      setSaveDialog((prev) => ({ ...prev, error: "Please enter a playlist name." }));
      return;
    }
    if (!sortedResults.length) {
      setSaveDialog((prev) => ({ ...prev, error: "Playlist has no items to save." }));
      return;
    }
    try {
      const saved = playlistStorage.savePlaylist(
        name.trim(),
        sortedResults,
        query || playlistTitle,
        mediaType,
      );
      setSaveDialog({ show: false, name: "", error: "" });
      loadSavedPlaylists();
      setSaveNotice(`Saved "${saved.name}"`);
      setTimeout(() => setSaveNotice(""), 2500);
    } catch (err) {
      setSaveDialog((prev) => ({
        ...prev,
        error: err.message || "Failed to save playlist.",
      }));
    }
  };

  const loadPlaylist = (playlist) => {
    setResults(playlist.items || []);
    setQuery(playlist.query || "");
    const nextMt = playlist.mediaType || "movie";
    setMediaType(nextMt);
    setMixer((prev) => ({
      ...prev,
      mediaType: nextMt,
      runtime: nextMt === "tv" ? "all" : prev.runtime,
    }));
    setSortMode("curated");
    setActivePresetId(null);
    setErrorMsg("");
    setShowSavedPlaylists(false);
    setPlaylistTitle(playlist.name);
    setSourceLabel("💾 Saved Playlist");
  };

  const deletePlaylist = (id) => {
    if (playlistStorage.deletePlaylist(id)) {
      loadSavedPlaylists();
    }
  };

  return (
    <div className="aiPlaylistsPage">
      <ContentWrapper>
        <div className="pageHeader">
          <h1 className="pageTitle">Smart Playlist Studio</h1>
          

          <div className="searchBar">
            <input
              type="text"
              placeholder="Try: 'binge-worthy mini-series', '90s sci-fi...'"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyUp={(e) => e.key === "Enter" && onSubmit()}
            />
            <button type="button" onClick={onSubmit} disabled={!query.trim()}>
              {loading ? "Building..." : "Create"}
            </button>
            <button
              type="button"
              className="save-btn"
              onClick={() =>
                setSaveDialog({
                  show: true,
                  name: query || playlistTitle,
                  error: "",
                })
              }
              disabled={!results.length}
            >
              💾 Save
            </button>
            <button
              type="button"
              className="saved-btn"
              onClick={() => setShowSavedPlaylists(!showSavedPlaylists)}
            >
              📂 Saved ({savedPlaylists.length})
            </button>
          </div>

          {saveNotice && <div className="save-toast">✓ {saveNotice}</div>}

          <CuratedPlaylistsShelf
            activePresetId={activePresetId}
            onSelectLivePlaylist={runLivePlaylist}
            onSelectPrebuiltPlaylist={handleSelectPrebuilt}
          />

          <PlaylistMixerBar
            mixer={mixer}
            onChangeMixer={setMixer}
            onApplyMixer={handleApplyMixer}
            onResetMixer={handleResetMixer}
            isExpanded={mixerExpanded}
            onToggleExpand={() => setMixerExpanded((prev) => !prev)}
          />

          {saveDialog.show && (
            <div
              className="save-dialog-overlay"
              onClick={() => setSaveDialog({ show: false, name: "", error: "" })}
            >
              <div
                className="save-dialog"
                onClick={(e) => e.stopPropagation()}
              >
                <h3>Save Playlist</h3>
                <input
                  type="text"
                  autoFocus
                  placeholder="Enter playlist name"
                  value={saveDialog.name}
                  onChange={(e) =>
                    setSaveDialog({
                      ...saveDialog,
                      name: e.target.value,
                      error: "",
                    })
                  }
                  onKeyUp={(e) =>
                    e.key === "Enter" && saveCurrentPlaylist(saveDialog.name)
                  }
                />
                {saveDialog.error && (
                  <p className="save-dialog-error">{saveDialog.error}</p>
                )}
                <div className="dialog-buttons">
                  <button
                    type="button"
                    onClick={() =>
                      setSaveDialog({ show: false, name: "", error: "" })
                    }
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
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
                          {(playlist.items || []).length} items • {playlist.mediaType} •{" "}
                          {new Date(playlist.createdAt).toLocaleDateString()}
                        </small>
                      </div>
                      <div className="playlist-actions">
                        <button
                          type="button"
                          onClick={() => loadPlaylist(playlist)}
                          className="load-btn"
                        >
                          Load
                        </button>
                        <button
                          type="button"
                          onClick={() => deletePlaylist(playlist.id)}
                          className="delete-btn"
                          aria-label="Delete playlist"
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

          {!loading && results.length === 0 ? (
            <div className="plEmptyState">
              <h3>No Titles Found</h3>
              <p>
                {errorMsg ||
                  "This playlist has no titles left. Load a curated collection or try a new search."}
              </p>
              <button
                type="button"
                onClick={() => runLivePlaylist(LIVE_ONLINE_PLAYLISTS[0])}
              >
                Load Trending This Week
              </button>
            </div>
          ) : (
            <>
              <PlaylistAnalyticsBar
                items={sortedResults}
                playlistTitle={playlistTitle}
                sourceLabel={sourceLabel}
              />
              <PlaylistGridView
                items={sortedResults}
                loading={loading}
                mediaType={mediaType}
                viewMode={viewMode}
                onChangeViewMode={setViewMode}
                sortMode={sortMode}
                onChangeSortMode={setSortMode}
                onShuffle={handleShuffle}
                onRemoveItem={handleRemoveItem}
              />
            </>
          )}
        </ContentWrapper>
      </div>
    </div>
  );
};

export default AIPlaylists;
