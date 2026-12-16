import React, { useState, useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import useFetch from "../../../hooks/useFetch";
import ContentWrapper from "../../../components/contentWrapper/ContentWrapper";
import Img from "../../../components/lazyLoadImage/Img";
import "./style.scss";

const EPISODES_PER_PAGE = 8;

const Episodes = ({ tvId, seasonNumber, seasonData }) => {
  const { data, loading } = useFetch(`/tv/${tvId}/season/${seasonNumber}`);
  const { url } = useSelector((state) => state.home);
  const navigate = useNavigate();
  const [currentPage, setCurrentPage] = useState(1);
  const episodesSectionRef = useRef(null);

  useEffect(() => {
    setCurrentPage(1);
  }, [seasonNumber, tvId]);

  const changePage = (nextPage) => {
    setCurrentPage(nextPage);
    const modal = episodesSectionRef.current?.closest(".episodesModal");
    if (modal) {
      modal.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      episodesSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  };

  const handleEpisodeClick = (episodeNumber) => {
    try {
      sessionStorage.setItem(
        `cinemate_return_season_${tvId}`,
        JSON.stringify({
          seasonNumber,
          scrollY: window.scrollY,
        }),
      );
    } catch (e) {
    }
    navigate(`/tv/${tvId}/season/${seasonNumber}/episode/${episodeNumber}`);
  };

  const skeleton = () => {
    return (
      <div className="skItem">
        <div className="episodeNumber skeleton"></div>
        <div className="episodePoster skeleton"></div>
        <div className="episodeInfo">
          <div className="title skeleton"></div>
          <div className="overview skeleton"></div>
          <div className="date skeleton"></div>
        </div>
      </div>
    );
  };

  const formatRuntime = (runtime) => {
    if (!runtime) return "";
    return `${runtime} min`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return "TBA";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  return (
    <div className="episodesSection" ref={episodesSectionRef}>
      <ContentWrapper>
        <div className="episodesHeader">
          <h3>Season {seasonNumber} Episodes</h3>
          <span className="episodeCount">
            {data?.episodes?.length || seasonData?.episode_count || 0} Episodes
          </span>
        </div>

        {!loading ? (
          data?.episodes?.length > 0 ? (
            (() => {
              const totalEpisodes = data.episodes.length;
              const totalPages = Math.max(
                1,
                Math.ceil(totalEpisodes / EPISODES_PER_PAGE),
              );
              const safePage = Math.min(currentPage, totalPages);
              const startIdx = (safePage - 1) * EPISODES_PER_PAGE;
              const pageEpisodes = data.episodes.slice(
                startIdx,
                startIdx + EPISODES_PER_PAGE,
              );

              return (
                <>
                  <div className="episodesList">
                    {pageEpisodes.map((episode) => (
                      <div
                        key={episode.id}
                        className="episodeItem"
                      >
                        <div className="episodeNumber">
                          {episode.episode_number}
                        </div>
                        <div className="episodePoster">
                          <Img
                            src={
                              episode.still_path
                                ? (url?.backdrop || "https://image.tmdb.org/t/p/w780") +
                                  episode.still_path
                                : "/placeholder-episode.jpg"
                            }
                          />
                        </div>
                        <div className="episodeInfo">
                          <div className="episodeTitle">
                            {episode.name || `Episode ${episode.episode_number}`}
                          </div>
                          <div className="episodeMeta">
                            <span className="airDate">
                              {formatDate(episode.air_date)}
                            </span>
                            {episode.runtime && (
                              <>
                                <span className="separator">•</span>
                                <span className="runtime">
                                  {formatRuntime(episode.runtime)}
                                </span>
                              </>
                            )}
                            {episode.vote_average > 0 && (
                              <>
                                <span className="separator">•</span>
                                <span className="rating">
                                  ⭐ {episode.vote_average.toFixed(1)}
                                </span>
                              </>
                            )}
                          </div>
                          {episode.overview && (
                            <div className="episodeOverview">
                              {episode.overview.length > 200
                                ? `${episode.overview.substring(0, 200)}...`
                                : episode.overview}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  {totalPages > 1 && (
                    <div className="episodesPagination">
                      <button
                        type="button"
                        className="epPageBtn"
                        disabled={safePage === 1}
                        onClick={() => changePage(Math.max(1, safePage - 1))}
                      >
                        Prev
                      </button>
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                        (num) => (
                          <button
                            type="button"
                            key={num}
                            className={`epPageBtn ${num === safePage ? "active" : ""}`}
                            onClick={() => changePage(num)}
                          >
                            {num}
                          </button>
                        ),
                      )}
                      <button
                        type="button"
                        className="epPageBtn"
                        disabled={safePage === totalPages}
                        onClick={() =>
                          changePage(Math.min(totalPages, safePage + 1))
                        }
                      >
                        Next
                      </button>
                      <span className="epPageInfo">
                        Page {safePage} of {totalPages}
                      </span>
                    </div>
                  )}
                </>
              );
            })()
          ) : (
            <div className="noEpisodes">
              <div className="noEpisodesIcon">📺</div>
              <div className="noEpisodesText">No episodes available</div>
              <div className="noEpisodesSubtext">
                Episode information will be updated when available
              </div>
            </div>
          )
        ) : (
          <div className="episodesSkeleton">
            {skeleton()}
            {skeleton()}
            {skeleton()}
            {skeleton()}
            {skeleton()}
          </div>
        )}
      </ContentWrapper>
    </div>
  );
};

export default Episodes;
