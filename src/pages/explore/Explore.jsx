import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import InfiniteScroll from "react-infinite-scroll-component";
import Select from "react-select";

import "./style.scss";

import useFetch from "../../hooks/useFetch";
import { fetchDataFromApi } from "../../utils/api";
import ContentWrapper from "../../components/contentWrapper/ContentWrapper";
import MovieCard from "../../components/movieCard/MovieCard";
import Spinner from "../../components/spinner/Spinner";


const getSortByData = (mediaType) => [
  { value: "popularity.desc", label: "Popularity Descending" },
  { value: "popularity.asc", label: "Popularity Ascending" },
  { value: "vote_average.desc", label: "Rating Descending" },
  { value: "vote_average.asc", label: "Rating Ascending" },
  {
    value:
      mediaType === "tv" ? "first_air_date.desc" : "primary_release_date.desc",
    label: "Release Date Descending",
  },
  {
    value:
      mediaType === "tv" ? "first_air_date.asc" : "primary_release_date.asc",
    label: "Release Date Ascending",
  },
  {
    value: mediaType === "tv" ? "name.asc" : "original_title.asc",
    label: "Title (A-Z)",
  },
  ...(mediaType === "movie"
    ? [{ value: "revenue.desc", label: "Revenue Descending" }]
    : []),
];

const certificationData = {
  movie: [
    { value: "G", label: "G - General Audiences" },
    { value: "PG", label: "PG - Parental Guidance" },
    { value: "PG-13", label: "PG-13" },
    { value: "R", label: "R - Restricted" },
    { value: "NC-17", label: "NC-17 - Adults Only" },
  ],
  tv: [
    { value: "TV-Y", label: "TV-Y - All Children" },
    { value: "TV-Y7", label: "TV-Y7 - Older Children" },
    { value: "TV-G", label: "TV-G - General Audience" },
    { value: "TV-PG", label: "TV-PG - Parental Guidance" },
    { value: "TV-14", label: "TV-14 - Parents Cautioned" },
    { value: "TV-MA", label: "TV-MA - Mature Audience" },
  ],
};

const languageData = [
  { value: "en", label: "English" },
  { value: "es", label: "Spanish" },
  { value: "fr", label: "French" },
  { value: "de", label: "German" },
  { value: "it", label: "Italian" },
  { value: "ja", label: "Japanese" },
  { value: "ko", label: "Korean" },
  { value: "zh", label: "Chinese" },
  { value: "hi", label: "Hindi" },
  { value: "pt", label: "Portuguese" },
  { value: "ru", label: "Russian" },
  { value: "ar", label: "Arabic" },
  { value: "tr", label: "Turkish" },
  { value: "th", label: "Thai" },
];

const ratingData = [
  { value: "9", label: "9+ ⭐ Masterpiece" },
  { value: "8", label: "8+ ⭐ Excellent" },
  { value: "7", label: "7+ ⭐ Great" },
  { value: "6", label: "6+ ⭐ Good" },
  { value: "5", label: "5+ ⭐ Average" },
  { value: "4", label: "4+ ⭐ Below Average" },
  { value: "3", label: "3+ ⭐ Poor" },
];

const voteCountData = [
  { value: "1000", label: "1000+ votes (Popular)" },
  { value: "500", label: "500+ votes (Well-known)" },
  { value: "200", label: "200+ votes (Moderate)" },
  { value: "100", label: "100+ votes (Some reviews)" },
  { value: "50", label: "50+ votes (Few reviews)" },
  { value: "10", label: "10+ votes (Any)" },
];

const runtimeData = {
  movie: [
    { value: "0-60", label: "Short (< 1 hour)" },
    { value: "60-90", label: "Standard (1-1.5 hours)" },
    { value: "90-120", label: "Medium (1.5-2 hours)" },
    { value: "120-150", label: "Long (2-2.5 hours)" },
    { value: "150-999", label: "Epic (2.5+ hours)" },
  ],
  tv: [
    { value: "0-30", label: "Short (< 30 min)" },
    { value: "30-45", label: "Standard (30-45 min)" },
    { value: "45-60", label: "Medium (45-60 min)" },
    { value: "60-999", label: "Long (60+ min)" },
  ],
};

const Explore = () => {
  const filtersRef = useRef({});
  const [data, setData] = useState(null);
  const [pageNum, setPageNum] = useState(1);
  const [loading, setLoading] = useState(false);
  const [genre, setGenre] = useState(null);
  const [sortby, setSortby] = useState(null);
  const [fromYear, setFromYear] = useState("");
  const [toYear, setToYear] = useState("");
  const [rating, setRating] = useState(null);
  const [voteCount, setVoteCount] = useState(null);
  const [language, setLanguage] = useState(null);
  const [certification, setCertification] = useState(null);
  const [runtime, setRuntime] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [activePreset, setActivePreset] = useState("latest");
  const [spotlight, setSpotlight] = useState(null);
  const { mediaType } = useParams();
  const navigate = useNavigate();

  const { data: genresData } = useFetch(`/genre/${mediaType}/list`);

  const currentYear = new Date().getFullYear();
  const yearOptions = [];
  for (let year = currentYear; year >= 1900; year--) {
    yearOptions.push({ value: year.toString(), label: year.toString() });
  }

  const fetchInitialData = () => {
    setLoading(true);
    fetchDataFromApi(`/discover/${mediaType}`, filtersRef.current)
      .then((res) => {
        if (res && res.results) {
          setData(res);
          setPageNum((prev) => prev + 1);
        } else {
          setData({ results: [], total_pages: 0, total_results: 0 });
          setPageNum(1);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching data:", err);
        setData({ results: [], total_pages: 0, total_results: 0 });
        setLoading(false);
      });
  };

  const fetchNextPageData = () => {
    fetchDataFromApi(`/discover/${mediaType}?page=${pageNum}`, filtersRef.current)
      .then((res) => {
        if (res && res.results) {
          if (data?.results) {
            setData({
              ...data,
              results: [...data?.results, ...res.results],
            });
          } else {
            setData(res);
          }
          setPageNum((prev) => prev + 1);
        }
      })
      .catch((err) => {
        console.error("Error fetching next page:", err);
      });
  };

  const getDefaultDateWindow = (mt) => {
    const now = new Date();
    const today = now.toISOString().split("T")[0];
    const oneYearAgo = new Date(
      now.getFullYear() - 1,
      now.getMonth(),
      now.getDate(),
    )
      .toISOString()
      .split("T")[0];
    const dateKey = mt === "tv" ? "first_air_date" : "primary_release_date";
    return {
      dateKey,
      today,
      oneYearAgo,
    };
  };

  useEffect(() => {
    const { dateKey, today, oneYearAgo } = getDefaultDateWindow(mediaType);
    filtersRef.current = {
      sort_by: "popularity.desc",
      [`${dateKey}.gte`]: oneYearAgo,
      [`${dateKey}.lte`]: today,
    };
    setData(null);
    setPageNum(1);
    setSortby({ value: "popularity.desc", label: "Popularity Descending" });
    setGenre(null);
    setFromYear("");
    setToYear("");
    setRating(null);
    setVoteCount(null);
    setLanguage(null);
    setCertification(null);
    setRuntime(null);
    setShowFilters(false);
    setActivePreset("latest");
    setSpotlight(null);
    fetchInitialData();
  }, [mediaType]);

  const applyPreset = (presetId) => {
    const { dateKey, today, oneYearAgo } = getDefaultDateWindow(mediaType);
    setActivePreset(presetId);
    setSpotlight(null);
    setGenre(null);
    setFromYear("");
    setToYear("");
    setLanguage(null);
    setCertification(null);
    setRuntime(null);

    if (presetId === "latest") {
      filtersRef.current = {
        sort_by: "popularity.desc",
        [`${dateKey}.gte`]: oneYearAgo,
        [`${dateKey}.lte`]: today,
      };
      setSortby({ value: "popularity.desc", label: "Popularity Descending" });
      setRating(null);
      setVoteCount(null);
    } else if (presetId === "acclaimed") {
      filtersRef.current = {
        sort_by: "vote_average.desc",
        "vote_average.gte": "8",
        "vote_count.gte": "500",
        [`${dateKey}.lte`]: today,
      };
      setSortby({ value: "vote_average.desc", label: "Rating Descending" });
      setRating({ value: "8", label: "8+ ⭐ Excellent" });
      setVoteCount({ value: "500", label: "500+ votes (Well-known)" });
    } else if (presetId === "gems") {
      filtersRef.current = {
        sort_by: "vote_average.desc",
        "vote_average.gte": "7.4",
        "vote_count.gte": "80",
        "vote_count.lte": "800",
        [`${dateKey}.lte`]: today,
      };
      setSortby({ value: "vote_average.desc", label: "Rating Descending" });
      setRating({ value: "7", label: "7+ ⭐ Great" });
      setVoteCount({ value: "100", label: "100+ votes (Some reviews)" });
    } else if (presetId === "quick") {
      const maxMin = mediaType === "tv" ? "35" : "100";
      filtersRef.current = {
        sort_by: "popularity.desc",
        "vote_count.gte": "100",
        "with_runtime.lte": maxMin,
        [`${dateKey}.lte`]: today,
      };
      setSortby({ value: "popularity.desc", label: "Popularity Descending" });
      setRating(null);
      setVoteCount({ value: "100", label: "100+ votes (Some reviews)" });
    }
    setActivePreset(null);
    setSpotlight(null);
    delete filtersRef.current["vote_count.lte"];
    setPageNum(1);
    fetchInitialData();
  };

  const handleSurprisePick = () => {
    const items = data?.results || [];
    if (!items.length) return;
    const pick = items[Math.floor(Math.random() * items.length)];
    setSpotlight(pick);
  };

  const onChange = (selectedItems, action) => {
    if (action.name === "sortby") {
      const dateKey =
        mediaType === "tv" ? "first_air_date" : "primary_release_date";
      setSortby(selectedItems);
      if (action.action !== "clear") {
        filtersRef.current.sort_by = selectedItems.value;
        if (!fromYear && selectedItems.value !== "popularity.desc") {
          delete filtersRef.current[`${dateKey}.gte`];
        }
        if (
          (selectedItems.value === "vote_average.desc" ||
            selectedItems.value === "vote_average.asc") &&
          !voteCount
        ) {
          filtersRef.current["vote_count.gte"] = 200;
        } else if (!voteCount) {
          delete filtersRef.current["vote_count.gte"];
        }
      } else {
        delete filtersRef.current.sort_by;
        if (!voteCount) {
          delete filtersRef.current["vote_count.gte"];
        }
      }
    }

    if (action.name === "genres") {
      setGenre(selectedItems);
      if (action.action !== "clear") {
        let genreId = selectedItems.map((g) => g.id);
        genreId = JSON.stringify(genreId).slice(1, -1);
        filtersRef.current.with_genres = genreId;
      } else {
        delete filtersRef.current.with_genres;
      }
    }

    if (action.name === "rating") {
      setRating(selectedItems);
      if (action.action !== "clear") {
        filtersRef.current["vote_average.gte"] = selectedItems.value;
      } else {
        delete filtersRef.current["vote_average.gte"];
      }
    }

    if (action.name === "voteCount") {
      setVoteCount(selectedItems);
      if (action.action !== "clear") {
        filtersRef.current["vote_count.gte"] = selectedItems.value;
      } else if (
        sortby?.value === "vote_average.desc" ||
        sortby?.value === "vote_average.asc"
      ) {
        filtersRef.current["vote_count.gte"] = 200;
      } else {
        delete filtersRef.current["vote_count.gte"];
      }
    }

    if (action.name === "language") {
      setLanguage(selectedItems);
      if (action.action !== "clear") {
        filtersRef.current.with_original_language = selectedItems.value;
      } else {
        delete filtersRef.current.with_original_language;
      }
    }

    if (action.name === "certification") {
      setCertification(selectedItems);
      if (action.action !== "clear") {
        filtersRef.current.certification_country = "US";
        filtersRef.current.certification = selectedItems.value;
      } else {
        delete filtersRef.current.certification_country;
        delete filtersRef.current.certification;
      }
    }

    if (action.name === "runtime") {
      setRuntime(selectedItems);
      if (action.action !== "clear") {
        const [min, max] = selectedItems.value.split("-");
        filtersRef.current["with_runtime.gte"] = min;
        if (max !== "999") {
          filtersRef.current["with_runtime.lte"] = max;
        } else {
          delete filtersRef.current["with_runtime.lte"];
        }
      } else {
        delete filtersRef.current["with_runtime.gte"];
        delete filtersRef.current["with_runtime.lte"];
      }
    }

    setPageNum(1);
    fetchInitialData();
  };

  const handleYearChange = (value, type) => {
    if (type === "from") {
      setFromYear(value);
      if (value) {
        if (mediaType === "tv") {
          filtersRef.current["first_air_date.gte"] = `${value}-01-01`;
        } else {
          filtersRef.current["primary_release_date.gte"] = `${value}-01-01`;
        }
      } else {
        if (mediaType === "tv") {
          delete filtersRef.current["first_air_date.gte"];
        } else {
          delete filtersRef.current["primary_release_date.gte"];
        }
      }
    } else {
      setToYear(value);
      if (value) {
        if (mediaType === "tv") {
          filtersRef.current["first_air_date.lte"] = `${value}-12-31`;
        } else {
          filtersRef.current["primary_release_date.lte"] = `${value}-12-31`;
        }
      } else {
        if (mediaType === "tv") {
          delete filtersRef.current["first_air_date.lte"];
        } else {
          delete filtersRef.current["primary_release_date.lte"];
        }
      }
    }
    setPageNum(1);
    fetchInitialData();
  };

  return (
    <div className="explorePage">
      <ContentWrapper>
        <div className="pageHeader">
          <div className="pageTitle">
            {mediaType === "tv" ? "Explore TV Shows" : "Explore Movies"}
          </div>
          <div className="quickPresetBar">
            <button
              type="button"
              className={`presetChip ${activePreset === "latest" ? "active" : ""}`}
              onClick={() => applyPreset("latest")}
            >
              🔥 Latest Popular
            </button>
            <button
              type="button"
              className={`presetChip ${activePreset === "acclaimed" ? "active" : ""}`}
              onClick={() => applyPreset("acclaimed")}
            >
              🏆 Critically Acclaimed
            </button>
            <button
              type="button"
              className={`presetChip ${activePreset === "gems" ? "active" : ""}`}
              onClick={() => applyPreset("gems")}
            >
              💎 Hidden Gems
            </button>
            <button
              type="button"
              className={`presetChip ${activePreset === "quick" ? "active" : ""}`}
              onClick={() => applyPreset("quick")}
            >
              ⚡ Quick Watch
            </button>
            {data?.results?.length > 0 && (
              <button
                type="button"
                className="presetChip presetChip--surprise"
                onClick={handleSurprisePick}
              >
                🎲 Surprise Pick
              </button>
            )}
            {activePreset !== "latest" && (
              <button
                type="button"
                className="presetChip presetChip--reset"
                onClick={() => applyPreset("latest")}
              >
                ↺ Reset
              </button>
            )}
          </div>
          <button
            className={`filterToggleBtn ${showFilters ? "active" : ""}`}
            onClick={() => setShowFilters(!showFilters)}
          >
            {showFilters ? "Hide Filters ✕" : "Filter & Sort 🎛️"}
          </button>
          <div className={`filters ${showFilters ? "show" : ""}`}>
            <div className="filtersRow fiveColumns">
              <Select
                isMulti
                name="genres"
                value={genre}
                closeMenuOnSelect={false}
                options={genresData?.genres}
                getOptionLabel={(option) => option.name}
                getOptionValue={(option) => option.id}
                onChange={onChange}
                placeholder="Genres"
                className="react-select-container filterItem"
                classNamePrefix="react-select"
              />
              <Select
                name="sortby"
                value={sortby}
                options={getSortByData(mediaType)}
                onChange={onChange}
                isClearable={true}
                placeholder="Sort By"
                className="react-select-container filterItem"
                classNamePrefix="react-select"
              />
              <Select
                name="fromYear"
                value={fromYear ? { value: fromYear, label: fromYear } : null}
                options={yearOptions}
                onChange={(selected) =>
                  handleYearChange(selected?.value || "", "from")
                }
                isClearable={true}
                placeholder="From Year"
                className="react-select-container filterItem"
                classNamePrefix="react-select"
              />
              <Select
                name="toYear"
                value={toYear ? { value: toYear, label: toYear } : null}
                options={yearOptions}
                onChange={(selected) =>
                  handleYearChange(selected?.value || "", "to")
                }
                isClearable={true}
                placeholder="To Year"
                className="react-select-container filterItem"
                classNamePrefix="react-select"
              />
              <Select
                name="rating"
                value={rating}
                options={ratingData}
                onChange={onChange}
                isClearable={true}
                placeholder="Min Rating"
                className="react-select-container filterItem"
                classNamePrefix="react-select"
              />
            </div>

            <div className="filtersRow fourColumns">
              <Select
                name="voteCount"
                value={voteCount}
                options={voteCountData}
                onChange={onChange}
                isClearable={true}
                placeholder="Min Votes"
                className="react-select-container filterItem"
                classNamePrefix="react-select"
              />
              <Select
                name="language"
                value={language}
                options={languageData}
                onChange={onChange}
                isClearable={true}
                placeholder="Language"
                className="react-select-container filterItem"
                classNamePrefix="react-select"
              />
              <Select
                name="certification"
                value={certification}
                options={certificationData[mediaType]}
                onChange={onChange}
                isClearable={true}
                placeholder="Rating"
                className="react-select-container filterItem"
                classNamePrefix="react-select"
              />
              <Select
                name="runtime"
                value={runtime}
                options={runtimeData[mediaType]}
                onChange={onChange}
                isClearable={true}
                placeholder="Runtime"
                className="react-select-container filterItem"
                classNamePrefix="react-select"
              />
            </div>
          </div>
        </div>
        {loading && <Spinner initial={true} />}
        {!loading && data?.total_results > 0 && (
          <div className="exploreResultsMeta">
            <span className="resultsCountPill">
              {data.total_results.toLocaleString()}{" "}
              {mediaType === "tv" ? "TV shows" : "movies"} matched
            </span>
          </div>
        )}
        {spotlight && (
          <div className="exploreSpotlightCard">
            <span className="spotlightTag">🎲 Tonight&apos;s Pick</span>
            <h4>{spotlight.title || spotlight.name}</h4>
            <div className="spotlightMeta">
              <span>
                {(spotlight.release_date || spotlight.first_air_date || "").slice(0, 4) ||
                  "N/A"}
              </span>
              {spotlight.vote_average > 0 && (
                <span className="gold">★ {spotlight.vote_average.toFixed(1)}</span>
              )}
            </div>
            {spotlight.overview && (
              <p className="spotlightOverview">{spotlight.overview}</p>
            )}
            <div className="spotlightBtns">
              <button
                type="button"
                className="primary"
                onClick={() => navigate(`/${mediaType}/${spotlight.id}`)}
              >
                View Details
              </button>
              <button type="button" onClick={handleSurprisePick}>
                ↻ Spin Again
              </button>
              <button type="button" onClick={() => setSpotlight(null)}>
                ✕ Close
              </button>
            </div>
          </div>
        )}
        {!loading && (
          <>
            {data?.results?.length > 0 ? (
              <InfiniteScroll
                className="content"
                dataLength={data?.results?.length || []}
                next={fetchNextPageData}
                hasMore={pageNum <= data?.total_pages}
                loader={<Spinner />}
              >
                {data?.results?.map((item, index) => {
                  if (item.media_type === "person") return;
                  return (
                    <MovieCard key={index} data={item} mediaType={mediaType} />
                  );
                })}
              </InfiniteScroll>
            ) : (
              <div className="resultNotFound">
                <div className="notFoundIcon">🔍</div>
                <div className="notFoundText">No results found!</div>
                <div className="notFoundSubtext">
                  Try adjusting your filters or search criteria
                </div>
              </div>
            )}
          </>
        )}
      </ContentWrapper>
    </div>
  );
};

export default Explore;
