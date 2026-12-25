import React, { useState, useEffect, useRef } from "react";
import {
  BsFillArrowLeftCircleFill,
  BsFillArrowRightCircleFill,
} from "react-icons/bs";

import "./style.scss";

import ContentWrapper from "../../../components/contentWrapper/ContentWrapper";
import { fetchAllAwards, groupAwardsByType } from "../../../utils/awardsApi";

const AwardsSection = ({ movieDetails, mediaType }) => {
  const [awardsData, setAwardsData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeFilter, setActiveFilter] = useState("all");

  const carouselContainer = useRef();
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(false);

  const checkScrollPosition = () => {
    const container = carouselContainer.current;
    if (container) {
      const { scrollLeft, scrollWidth, clientWidth } = container;
      setShowLeftArrow(scrollLeft > 5);
      setShowRightArrow(scrollLeft + clientWidth < scrollWidth - 5);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const loadAwards = async () => {
      if (movieDetails && movieDetails.id) {
        setAwardsData(null);
        setActiveFilter("all");
        setLoading(true);
        try {
          const title = movieDetails.title || movieDetails.name;
          const releaseDate =
            movieDetails.release_date || movieDetails.first_air_date;
          const releaseYear = releaseDate
            ? new Date(releaseDate).getFullYear()
            : null;
          const imdbId =
            movieDetails.external_ids?.imdb_id || movieDetails.imdb_id || null;

          const {
            awards: fetchedAwards,
            summary,
            unreleased,
            source,
            imdbId: resolvedImdbId,
          } = await fetchAllAwards({
            title,
            year: releaseYear,
            mediaType: mediaType || "movie",
            tmdbId: movieDetails.id,
            imdbId,
            releaseDate,
            status: movieDetails.status,
          });

          const awardsWithIds = fetchedAwards.map((award, index) => ({
            ...award,
            id: `award_${index}`,
          }));

          if (!isMounted) return;

          setAwardsData({
            awards: awardsWithIds,
            summary,
            grouped: groupAwardsByType(awardsWithIds),
            unreleased: Boolean(unreleased),
            source,
            imdbId: resolvedImdbId || imdbId,
          });
          setLoading(false);
        } catch (error) {
          console.error("Failed to load awards:", error);
          if (isMounted) {
            setAwardsData(null);
            setLoading(false);
          }
        }
      }
    };

    loadAwards();

    return () => {
      isMounted = false;
    };
  }, [movieDetails, mediaType]);

  useEffect(() => {
    const container = carouselContainer.current;
    if (container && awardsData?.awards && awardsData.awards.length > 0) {
      const timer = setTimeout(checkScrollPosition, 100);

      container.addEventListener("scroll", checkScrollPosition);
      window.addEventListener("resize", checkScrollPosition);

      return () => {
        clearTimeout(timer);
        container.removeEventListener("scroll", checkScrollPosition);
        window.removeEventListener("resize", checkScrollPosition);
      };
    }
  }, [awardsData, loading, activeFilter]);

  const navigate = (direction) => {
    const container = carouselContainer.current;
    if (container) {
      const scrollAmount =
        direction === "left"
          ? container.scrollLeft - container.clientWidth
          : container.scrollLeft + container.clientWidth;

      container.scrollTo({
        left: scrollAmount,
        behavior: "smooth",
      });
    }
  };

  const skeleton = () => {
    return (
      <div className="skItem">
        <div className="row skeleton"></div>
        <div className="row2 skeleton"></div>
        <div className="row3 skeleton"></div>
      </div>
    );
  };

  const awardsList = awardsData?.awards || [];
  const wonCount = awardsList.filter((a) => a.result === "Won").length;
  const nominatedCount = awardsList.filter((a) => a.result === "Nominated").length;
  const filteredAwards =
    activeFilter === "all"
      ? awardsList
      : awardsList.filter(
        (a) => (a.result || "").toLowerCase() === activeFilter,
      );

  return (
    <div className="awardsSection">
      <ContentWrapper>
        <div className="sectionHeading">
          {mediaType === "tv" ? "🏆 TV Awards" : "🏆 Movie Awards"}
          {awardsData?.source && awardsList.length > 0 && (
            <span className="dataSource">Verified via {awardsData.source}</span>
          )}
        </div>
        {!loading ? (
          awardsData && awardsList && awardsList.length > 0 ? (
            <div className="awardsContent">
              {awardsData.summary && (
                <div className="awardsSummary">
                  <div className="summaryText">
                    <div className="omdbAwardsSummary">
                      {awardsData.summary}
                    </div>
                    {awardsData.imdbId && /^tt\d+$/.test(awardsData.imdbId) && (
                      <a
                        className="imdbVerifyLink"
                        href={`https://www.imdb.com/title/${awardsData.imdbId}/awards/`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        View full breakdown on IMDb ↗
                      </a>
                    )}
                  </div>
                </div>
              )}
              <div className="awardsFilterBar">
                <button
                  type="button"
                  className={`filterTab ${activeFilter === "all" ? "active" : ""}`}
                  onClick={() => setActiveFilter("all")}
                >
                  All ({awardsList.length})
                </button>
                {wonCount > 0 && (
                  <button
                    type="button"
                    className={`filterTab won ${activeFilter === "won" ? "active" : ""}`}
                    onClick={() => setActiveFilter("won")}
                  >
                    Won ({wonCount})
                  </button>
                )}
                {nominatedCount > 0 && (
                  <button
                    type="button"
                    className={`filterTab nominated ${activeFilter === "nominated" ? "active" : ""}`}
                    onClick={() => setActiveFilter("nominated")}
                  >
                    Nominated ({nominatedCount})
                  </button>
                )}
              </div>
              {filteredAwards.length > 0 && (
                <div className="awardsCarouselWrapper">
                  <BsFillArrowLeftCircleFill
                    className={`carouselLeftNav arrow ${!showLeftArrow ? "disabled" : ""}`}
                    onClick={() => navigate("left")}
                  />
                  <BsFillArrowRightCircleFill
                    className={`carouselRighttNav arrow ${!showRightArrow ? "disabled" : ""}`}
                    onClick={() => navigate("right")}
                  />
                  <div className="awardsList" ref={carouselContainer}>
                    {filteredAwards.map((award) => (
                      <div key={award.id} className="awardItem">
                        <div className="awardHeader">
                          <div className="awardName">{award.award}</div>
                          <div
                            className={`awardResult ${(award.result || "").toLowerCase()}`}
                          >
                            {award.result}
                          </div>
                        </div>
                        <div className="awardDetails">
                          <div className="awardCategory">{award.category}</div>
                          <div className="awardYear">{award.year}</div>
                        </div>
                        {award.nominees && award.nominees.length > 0 && (
                          <div className="awardNominees">
                            <span className="nomineesLabel">
                              {award.result === "Won" ? "Winner:" : "Nominee:"}
                            </span>
                            <span className="nomineesList">
                              {award.nominees.join(", ")}
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="awardsEmpty">
              <div className="noAwards">
                <div className="noAwardsIcon">
                  {awardsData?.unreleased ? "🗓️" : "🏆"}
                </div>
                <div className="noAwardsText">
                  {awardsData?.unreleased
                    ? "Not yet released"
                    : "No awards data available"}
                </div>
                <div className="noAwardsSubtext">
                  {awardsData?.unreleased
                    ? "Verified award records will appear after release"
                    : `No verified award records found for this ${mediaType === "tv" ? "TV show" : "movie"}`}
                </div>
              </div>
            </div>
          )
        ) : (
          <div className="awardsList">
            {[...Array(4)].map((_, index) => (
              <div key={index} className="awardItem">
                {skeleton()}
              </div>
            ))}
          </div>
        )}
      </ContentWrapper>
    </div>
  );
};

export default AwardsSection;
