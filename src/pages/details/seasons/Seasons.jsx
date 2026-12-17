import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { useParams, useNavigationType } from "react-router-dom";
import { useSelector } from "react-redux";

import useFetch from "../../../hooks/useFetch";
import ContentWrapper from "../../../components/contentWrapper/ContentWrapper";
import Img from "../../../components/lazyLoadImage/Img";
import Episodes from "../episodes/Episodes";
import SeasonComparison from "./SeasonComparison";
import "./style.scss";

const Seasons = ({ data, loading }) => {
  const { id } = useParams();
  const navigationType = useNavigationType();
  const [selectedSeason, setSelectedSeason] = useState(null);
  const episodesRef = useRef(null);
  const restoringBackRef = useRef(false);
  const { url } = useSelector((state) => state.home);

  const skeleton = () => {
    return (
      <div className="skItem">
        <div className="posterBlock skeleton"></div>
        <div className="textBlock">
          <div className="title skeleton"></div>
          <div className="date skeleton"></div>
        </div>
      </div>
    );
  };

  const handleSeasonClick = (season) => {
    restoringBackRef.current = false;
    const newSelectedSeason = selectedSeason?.id === season.id ? null : season;
    setSelectedSeason(newSelectedSeason);
  };

  useEffect(() => {
    if (!id || !data?.seasons || navigationType !== "POP") return;
    try {
      const savedRaw = sessionStorage.getItem(`cinemate_return_season_${id}`);
      if (!savedRaw) return;
      const saved = JSON.parse(savedRaw);
      sessionStorage.removeItem(`cinemate_return_season_${id}`);

      const matchedSeason = data.seasons.find(
        (s) => s.season_number === Number(saved.seasonNumber),
      );
      if (matchedSeason) {
        restoringBackRef.current = true;
        setSelectedSeason(matchedSeason);
        const targetY = Number(saved.scrollY);
        setTimeout(() => {
          if (!Number.isNaN(targetY) && targetY > 0) {
            window.scrollTo({ top: targetY, behavior: "auto" });
          } else if (episodesRef.current) {
            episodesRef.current.scrollIntoView({
              behavior: "auto",
              block: "start",
            });
          }
          restoringBackRef.current = false;
        }, 250);
      }
    } catch (e) {
    }
  }, [id, data?.seasons, navigationType]);

  useEffect(() => {
    if (!selectedSeason) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setSelectedSeason(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [selectedSeason]);

  return (
    <div className="seasonsSection">
      <ContentWrapper>
        <div className="sectionHeading">Seasons</div>
        {!loading ? (
          <>
            {data?.seasons?.filter((season) => season.season_number > 0)
              ?.length > 0 && <SeasonComparison seasons={data.seasons} />}

            {data?.seasons?.filter((season) => season.season_number > 0)
              ?.length > 0 ? (
              <div className="seasonsList">
                {data.seasons
                  ?.filter((season) => season.season_number > 0)
                  ?.sort((a, b) => b.season_number - a.season_number)
                  ?.map((season) => (
                    <div
                      key={season.id}
                      className={`seasonItem ${
                        selectedSeason?.id === season.id ? "active" : ""
                      }`}
                      onClick={() => handleSeasonClick(season)}
                    >
                      <div className="seasonPoster">
                        <Img
                          src={
                            season.poster_path && url?.poster
                              ? url.poster + season.poster_path
                              : "/placeholder-season.jpg"
                          }
                        />
                      </div>
                      <div className="seasonInfo">
                        <div className="seasonName">
                          Season {season.season_number}
                        </div>
                        <div className="seasonDetails">
                          {season.episode_count} Episodes •{" "}
                          {season.air_date
                            ? new Date(season.air_date).getFullYear()
                            : "TBA"}
                        </div>
                        {season.overview && (
                          <div className="seasonOverview">
                            {season.overview.length > 150
                              ? `${season.overview.substring(0, 150)}...`
                              : season.overview}
                          </div>
                        )}
                      </div>
                      <div className="expandIcon">
                        {selectedSeason?.id === season.id ? "−" : "+"}
                      </div>
                    </div>
                  ))}
              </div>
            ) : (
              <div className="noSeasons">
                <div className="noSeasonsIcon">📺</div>
                <div className="noSeasonsText">No seasons available</div>
                <div className="noSeasonsSubtext">
                  Season information will be updated when available
                </div>
              </div>
            )}

            {selectedSeason &&
              createPortal(
                <div
                  className="episodesModalOverlay"
                  onClick={() => setSelectedSeason(null)}
                >
                  <div
                    className="episodesModal"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      className="episodesModalClose"
                      onClick={() => setSelectedSeason(null)}
                      aria-label="Close episodes"
                    >
                      ✕
                    </button>
                    <Episodes
                      tvId={id}
                      seasonNumber={selectedSeason.season_number}
                      seasonData={selectedSeason}
                    />
                  </div>
                </div>,
                document.body,
              )}
          </>
        ) : (
          <div className="seasonsSkeleton">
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

export default Seasons;
