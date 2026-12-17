import React, { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  FaFilm,
  FaTv,
  FaChevronRight,
  FaMagic,
  FaBalanceScale,
  FaTrophy,
  FaDice,
  FaUsers,
} from "react-icons/fa";
import "./style.scss";
import useFetch from "../../../hooks/useFetch";
import Img from "../../../components/lazyLoadImage/Img";
import ContentWrapper from "../../../components/contentWrapper/ContentWrapper";

const HeroBanner = () => {
  const [background, setBackground] = useState("");
  const [currentItem, setCurrentItem] = useState(null);
  const [query, setQuery] = useState("");

  const recentIndicesRef = useRef([]);

  const { url } = useSelector((state) => state.home);
  const navigate = useNavigate();

  const { data: upcomingData, loading: upcomingLoading } =
    useFetch("/movie/upcoming");
  const { data: trendingPage1, loading: trendingLoading1 } = useFetch(
    "/trending/all/week?page=1",
  );
  const { data: trendingPage2, loading: trendingLoading2 } = useFetch(
    "/trending/all/week?page=2",
  );

  const loading = upcomingLoading || trendingLoading1 || trendingLoading2;

  const combinedData = useMemo(() => {
    if (!upcomingData && !trendingPage1 && !trendingPage2) return null;

    const rawList = [
      ...(upcomingData?.results || []),
      ...(trendingPage1?.results || []),
      ...(trendingPage2?.results || []),
    ];

    const seenIds = new Set();
    const uniqueResults = [];

    rawList.forEach((item) => {
      if (item && item.id && item.backdrop_path && !seenIds.has(item.id)) {
        seenIds.add(item.id);
        uniqueResults.push(item);
      }
    });

    return uniqueResults.length > 0 ? { results: uniqueResults } : null;
  }, [upcomingData, trendingPage1, trendingPage2]);

  useEffect(() => {
    recentIndicesRef.current = [];

    const changeBg = () => {
      const totalItems = combinedData?.results?.length || 0;
      if (totalItems === 0) return;

      let randomIndex;
      let attempts = 0;
      do {
        randomIndex = Math.floor(Math.random() * totalItems);
        attempts++;
      } while (recentIndicesRef.current.includes(randomIndex) && attempts < 20);

      const item = combinedData.results[randomIndex];
      const bg = item?.backdrop_path;
      setBackground(bg && url?.backdrop ? url.backdrop + bg : "");
      setCurrentItem(item || null);

      recentIndicesRef.current.push(randomIndex);
      if (recentIndicesRef.current.length > 30) {
        recentIndicesRef.current.shift();
      }
    };

    changeBg();

    const interval = setInterval(() => {
      changeBg();
    }, 4000);

    return () => clearInterval(interval);
  }, [combinedData, url?.backdrop]);

  const executeSearch = () => {
    const trimmed = query.trim();
    if (!trimmed) return;
    navigate(`/search/${encodeURIComponent(trimmed)}`);
  };

  const searchQueryHandle = (event) => {
    if (event.key === "Enter") {
      executeSearch();
    }
  };

  const handleSurpriseMe = () => {
    const pool = combinedData?.results || [];
    if (pool.length === 0) {
      navigate("/explore/movie");
      return;
    }
    const pick = pool[Math.floor(Math.random() * pool.length)];
    const type =
      pick.media_type === "tv" ||
        (!pick.media_type && (pick.first_air_date || (pick.name && !pick.title)))
        ? "tv"
        : "movie";
    navigate(`/${type}/${pick.id}`);
  };

  const currentMediaType = currentItem
    ? currentItem.media_type === "tv" ||
      (!currentItem.media_type &&
        (currentItem.first_air_date ||
          (currentItem.name && !currentItem.title)))
      ? "tv"
      : "movie"
    : "movie";
  const currentTitle = currentItem?.title || currentItem?.name || "";
  const currentYear = (
    currentItem?.release_date ||
    currentItem?.first_air_date ||
    ""
  ).slice(0, 4);

  return (
    <div className="heroBanner">
      {!loading && background && (
        <div className="backdrop-img">
          <Img src={background} />
        </div>
      )}

      <div className="opacity-layer"></div>

      {!loading && currentItem?.id && currentTitle && (
        <button
          type="button"
          className="bgItemBadge"
          onClick={() => navigate(`/${currentMediaType}/${currentItem.id}`)}
          title={`View details for ${currentTitle}`}
        >
          <span className="bgItemIcon">
            {currentMediaType === "tv" ? <FaTv /> : <FaFilm />}
          </span>
          <span className="bgItemTitle">{currentTitle}</span>
          {currentYear && <span className="bgItemYear">({currentYear})</span>}
          <FaChevronRight className="bgItemArrow" />
        </button>
      )}

      <ContentWrapper>
        <div className="heroBannerContent">
          <h1 className="title">Discover. Compare. Binge Smarter.</h1>
          <p className="subTitle">
            Explore movies, TV shows, cast, streaming picks, and community
            discussions in one place.
          </p>

          <div className="searchContainer">
            <div className="searchContent">
              <div className="searchInput">
                <input
                  type="text"
                  value={query}
                  placeholder="Search for a movie, TV show, or person..."
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyUp={searchQueryHandle}
                />
                <button type="button" onClick={executeSearch}>
                  Search
                </button>
              </div>
            </div>
          </div>

          <div className="heroQuickActions">
            <button
              type="button"
              className="quickChip"
              onClick={() => navigate("/ai-playlists")}
            >
              <FaMagic />
              <span>Smart Playlists</span>
            </button>
            <button
              type="button"
              className="quickChip"
              onClick={() => navigate("/compare")}
            >
              <FaBalanceScale />
              <span>Compare Movies</span>
            </button>
            <button
              type="button"
              className="quickChip"
              onClick={() => navigate("/searchPeople")}
            >
              <FaUsers />
              <span>Explore People</span>
            </button>
            <button
              type="button"
              className="quickChip"
              onClick={() => navigate("/top-movies")}
            >
              <FaTrophy />
              <span>Top Rated</span>
            </button>
            <button
              type="button"
              className="quickChip surpriseChip"
              onClick={handleSurpriseMe}
            >
              <FaDice />
              <span>Surprise Me</span>
            </button>
          </div>
        </div>
      </ContentWrapper>
    </div>
  );
};

export default HeroBanner;
