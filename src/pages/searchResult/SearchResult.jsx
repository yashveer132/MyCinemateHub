import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import InfiniteScroll from "react-infinite-scroll-component";
import { FaMagic, FaUser } from "react-icons/fa";

import "./style.scss";

import { fetchDataFromApi } from "../../utils/api";
import { correctSpelling } from "../../utils/gemini";
import ContentWrapper from "../../components/contentWrapper/ContentWrapper";
import MovieCard from "../../components/movieCard/MovieCard";
import Spinner from "../../components/spinner/Spinner";
import noResults from "../../assets/no-results.png";

const SearchResult = () => {
  const [data, setData] = useState(null);
  const [pageNum, setPageNum] = useState(1);
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState("");
  const [correctedQuery, setCorrectedQuery] = useState("");
  const { query } = useParams();
  const navigate = useNavigate();
  const { url } = useSelector((state) => state.home);

  const fetchInitialData = async () => {
    setLoading(true);
    setLoadingStep("searching");

    try {
      const initialRes = await fetchDataFromApi(
        `/search/multi?query=${encodeURIComponent(query)}&page=1`,
      );

      if (initialRes?.results?.length > 0) {
        setCorrectedQuery(query);
        setData(initialRes);
        setPageNum(2);
        return;
      }

      setLoadingStep("spelling");
      let corrected = query;
      try {
        corrected = await correctSpelling(query);
      } catch (e) {
        console.error("AI spelling correction failed:", e);
      }
      setCorrectedQuery(corrected);

      if (corrected && corrected.toLowerCase() !== query.trim().toLowerCase()) {
        setLoadingStep("searching");
        const correctedRes = await fetchDataFromApi(
          `/search/multi?query=${encodeURIComponent(corrected)}&page=1`,
        );
        setData(correctedRes);
      } else {
        setData(initialRes);
      }
      setPageNum(2);
    } finally {
      setLoading(false);
      setLoadingStep("");
    }
  };

  const fetchNextPageData = () => {
    if (!correctedQuery) return;
    fetchDataFromApi(
      `/search/multi?query=${encodeURIComponent(correctedQuery)}&page=${pageNum}`,
    ).then((res) => {
      if (!res?.results) return;
      if (data?.results) {
        setData({
          ...data,
          results: [...data.results, ...res.results],
        });
      } else {
        setData(res);
      }
      setPageNum((prev) => prev + 1);
    });
  };

  useEffect(() => {
    setPageNum(1);
    setCorrectedQuery("");
    fetchInitialData();
  }, [query]);

  const allResults = data?.results || [];
  const peopleResults = allResults.filter((item) => item.media_type === "person");
  const mediaResults = allResults.filter((item) => item.media_type !== "person");
  const activeQuery = correctedQuery || query;

  return (
    <div className="searchResultsPage">
      {loading && (
        <Spinner
          initial={true}
          label={
            loadingStep === "spelling"
              ? "Analyzing search query spelling..."
              : "Retrieving relevant matches from TMDB..."
          }
        />
      )}
      {!loading && (
        <ContentWrapper>
          {allResults.length > 0 ? (
            <>
              <div className="pageTitle">
                {`Search ${data?.total_results > 1 ? "results" : "result"
                  } of '${activeQuery}'`}
              </div>
              {correctedQuery &&
                query &&
                correctedQuery.toLowerCase() !== query.toLowerCase() && (
                  <div className="spellingCorrectionInfo">
                    Showing results for{" "}
                    <span className="highlight">"{correctedQuery}"</span>{" "}
                    instead of <span className="original">"{query}"</span>
                  </div>
                )}

              {peopleResults.length > 0 && (
                <div className="peopleResultsStrip">
                  <div className="stripLabel">People</div>
                  <div className="peopleChips">
                    {peopleResults.slice(0, 10).map((person) => (
                      <button
                        type="button"
                        key={person.id}
                        className="personChip"
                        onClick={() => navigate(`/person/${person.id}`)}
                      >
                        {person.profile_path && url?.profile ? (
                          <img
                            src={url.profile + person.profile_path}
                            alt={person.name}
                          />
                        ) : (
                          <span className="personAvatarFallback">
                            <FaUser />
                          </span>
                        )}
                        <div className="personMeta">
                          <span className="personName">{person.name}</span>
                          {person.known_for_department && (
                            <span className="personDept">
                              {person.known_for_department}
                            </span>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {mediaResults.length > 0 && (
                <InfiniteScroll
                  className="content"
                  dataLength={allResults.length}
                  next={fetchNextPageData}
                  hasMore={pageNum <= (data?.total_pages || 1)}
                  loader={<Spinner />}
                >
                  {mediaResults.map((item) => (
                    <MovieCard
                      key={`${item.media_type || "media"}-${item.id}`}
                      data={item}
                      fromSearch={true}
                    />
                  ))}
                </InfiniteScroll>
              )}
            </>
          ) : (
            <div className="noResultsCard">
              <img
                src={noResults}
                alt="No Results"
                className="noResultsImage"
              />
              <h2 className="noResultsTitle">Oops! No Results Found</h2>
              <p className="noResultsMessage">
                We couldn't find any movies, TV shows, or people matching "
                {activeQuery}". Try adjusting your search terms or ask Cinemate
                AI to discover matches by mood or plot.
              </p>
              <button
                type="button"
                className="tryAiSearchBtn"
                onClick={() =>
                  navigate(`/ai-playlists?q=${encodeURIComponent(activeQuery)}`)
                }
              >
                <FaMagic />
                <span>Try AI Smart Search</span>
              </button>
            </div>
          )}
        </ContentWrapper>
      )}
    </div>
  );
};

export default SearchResult;
