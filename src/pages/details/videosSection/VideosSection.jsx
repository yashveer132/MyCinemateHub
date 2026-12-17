import React, { useState, useEffect, useRef } from "react";
import {
  BsFillArrowLeftCircleFill,
  BsFillArrowRightCircleFill,
  BsYoutube,
  BsCheckCircleFill,
  BsPlayCircleFill,
} from "react-icons/bs";
import { AiOutlineClose } from "react-icons/ai";

import "./style.scss";

import ContentWrapper from "../../../components/contentWrapper/ContentWrapper";
import {
  searchOfficialTrailers,
  searchBehindTheScenes,
  searchInterviewsPodcasts,
  searchFanReactions,
  searchFestivalsPremieres,
  formatViewCount,
  parseDuration,
  isYouTubeConfigured,
} from "../../../utils/features/youtubeVideos";

const VideosSection = ({ data, loading, movieDetails }) => {
  const [videos, setVideos] = useState({
    trailers: [],
    bts: [],
    interviews: [],
    reactions: [],
    premieres: [],
  });
  const [loadingVideos, setLoadingVideos] = useState(false);
  const [activeTab, setActiveTab] = useState("trailers");

  const [showYouTubeModal, setShowYouTubeModal] = useState(false);
  const [currentVideo, setCurrentVideo] = useState(null);
  const [autoplay, setAutoplay] = useState(true);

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

    const loadAllVideos = async () => {
      if (movieDetails && isYouTubeConfigured()) {
        setLoadingVideos(true);
        try {
          const title = movieDetails.title || movieDetails.name;
          const mediaType = movieDetails.title ? "movie" : "tv";
          const releaseDate =
            movieDetails.release_date || movieDetails.first_air_date;
          const year = releaseDate
            ? new Date(releaseDate).getFullYear().toString()
            : "";
          const cast = movieDetails.credits?.cast || [];

          const [trailers, bts, interviews, reactions, premieres] =
            await Promise.all([
              searchOfficialTrailers(title, year, mediaType),
              searchBehindTheScenes(title, year, mediaType),
              searchInterviewsPodcasts(title, year, cast, mediaType),
              searchFanReactions(title, year, mediaType),
              searchFestivalsPremieres(title, year, mediaType),
            ]);

          if (isMounted) {
            const globalSeen = new Set();
            const dedupeUnique = (list) =>
              (list || []).filter((v) => {
                if (!v?.id || globalSeen.has(v.id)) return false;
                globalSeen.add(v.id);
                return true;
              });

            setVideos({
              trailers: dedupeUnique(trailers),
              bts: dedupeUnique(bts),
              interviews: dedupeUnique(interviews),
              reactions: dedupeUnique(reactions),
              premieres: dedupeUnique(premieres),
            });
          }
        } catch (error) {
          console.error("[VIDEOS_SECTION] Failed to load videos:", error);
        } finally {
          if (isMounted) {
            setLoadingVideos(false);
          }
        }
      }
    };

    loadAllVideos();

    return () => {
      isMounted = false;
    };
  }, [movieDetails]);

  useEffect(() => {
    const container = carouselContainer.current;
    if (container && videos[activeTab]?.length > 0) {
      const timer = setTimeout(checkScrollPosition, 100);

      container.addEventListener("scroll", checkScrollPosition);
      window.addEventListener("resize", checkScrollPosition);

      return () => {
        clearTimeout(timer);
        container.removeEventListener("scroll", checkScrollPosition);
        window.removeEventListener("resize", checkScrollPosition);
      };
    }
  }, [videos, activeTab, loadingVideos]);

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

  const handleVideoClick = (video) => {
    setCurrentVideo(video);
    setShowYouTubeModal(true);
  };

  const handleCloseYouTubeModal = () => {
    setShowYouTubeModal(false);
    setCurrentVideo(null);
  };

  const isOfficialChannel = (channelTitle) => {
    const official = (channelTitle || "").toLowerCase();
    return (
      official.includes("official") ||
      official.includes("vevo") ||
      official.includes("studios") ||
      official.includes("pictures") ||
      official.includes("entertainment")
    );
  };

  const skeleton = () => {
    return (
      <div className="skeletonItem">
        <div className="posterBlock skeleton"></div>
        <div className="textBlock">
          <div className="title skeleton"></div>
          <div className="artist skeleton"></div>
        </div>
      </div>
    );
  };

  if (!isYouTubeConfigured()) {
    return (
      <div className="videosSection">
        <ContentWrapper>
          <div className="sectionHeading">🎬 Videos</div>
          <div className="videosEmpty">
            <div className="noVideos">
              <div className="noVideosIcon">⚠️</div>
              <div className="noVideosText">YouTube API Not Configured</div>
              <div className="noVideosSubtext">
                Please add VITE_YOUTUBE_API_KEY to your .env file
              </div>
            </div>
          </div>
        </ContentWrapper>
      </div>
    );
  }

  const showQuotaExceeded =
    !loadingVideos && Object.values(videos).every((arr) => arr.length === 0);

  const currentItems = videos[activeTab] || [];

  return (
    <div className="videosSection">
      <ContentWrapper>
        <div className="sectionHeading">🎬 Videos</div>

        <div className="videoTabs">
          <button
            className={`tabButton ${activeTab === "trailers" ? "active" : ""}`}
            onClick={() => setActiveTab("trailers")}
          >
            🎬 Trailers
            {videos.trailers.length > 0 && (
              <span className="tabCount">{videos.trailers.length}</span>
            )}
          </button>
          <button
            className={`tabButton ${activeTab === "bts" ? "active" : ""}`}
            onClick={() => setActiveTab("bts")}
          >
            🎥 Behind The Scenes
            {videos.bts.length > 0 && (
              <span className="tabCount">{videos.bts.length}</span>
            )}
          </button>
          <button
            className={`tabButton ${activeTab === "interviews" ? "active" : ""}`}
            onClick={() => setActiveTab("interviews")}
          >
            🎙️ Interviews
            {videos.interviews.length > 0 && (
              <span className="tabCount">{videos.interviews.length}</span>
            )}
          </button>
          <button
            className={`tabButton ${activeTab === "reactions" ? "active" : ""}`}
            onClick={() => setActiveTab("reactions")}
          >
            🌟 Fan Reactions
            {videos.reactions.length > 0 && (
              <span className="tabCount">{videos.reactions.length}</span>
            )}
          </button>
          <button
            className={`tabButton ${activeTab === "premieres" ? "active" : ""}`}
            onClick={() => setActiveTab("premieres")}
          >
            🎭 Premieres
            {videos.premieres.length > 0 && (
              <span className="tabCount">{videos.premieres.length}</span>
            )}
          </button>
        </div>

        {!loadingVideos ? (
          currentItems && currentItems.length > 0 ? (
            <div className="videosCarouselWrapper">
              <BsFillArrowLeftCircleFill
                className={`carouselLeftNav arrow ${!showLeftArrow ? "disabled" : ""}`}
                onClick={() => navigate("left")}
              />
              <BsFillArrowRightCircleFill
                className={`carouselRighttNav arrow ${!showRightArrow ? "disabled" : ""}`}
                onClick={() => navigate("right")}
              />
              <div className="videosGrid" ref={carouselContainer}>
                {currentItems.map((item, index) => (
                  <div
                    key={item.id}
                    className="videoItem youtubeVideoItem"
                    onClick={() => handleVideoClick(item)}
                  >
                    <div className="posterBlock">
                      <img
                        src={item.thumbnailHigh || item.thumbnail}
                        alt={item.title}
                        loading="lazy"
                      />

                      {isOfficialChannel(item.channelTitle) && (
                        <div className="officialBadge">
                          <BsCheckCircleFill /> Official
                        </div>
                      )}

                      <div className="playOverlay">
                        <BsPlayCircleFill className="playIcon" />
                        <span className="playText">Play on YouTube</span>
                      </div>

                      {item.stats?.duration && (
                        <div className="durationBadge">
                          {parseDuration(item.stats.duration)}
                        </div>
                      )}

                      <div
                        className={`matchRankContainer ${index === 0 ? "highest" : ""}`}
                      >
                        <span className="rankCircle">{index + 1}</span>
                        {index === 0 && (
                          <span className="bestMatchText">Top Match</span>
                        )}
                      </div>
                    </div>

                    <div className="textBlock">
                      <div className="videoTitle" title={item.title}>
                        {item.title}
                      </div>
                      <div className="videoChannel">
                        <BsYoutube className="ytChannelIcon" />
                        {item.channelTitle}
                      </div>
                      {item.stats?.viewCount && (
                        <div className="videoMeta">
                          <span className="viewCount">
                            👁️ {formatViewCount(item.stats.viewCount)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : showQuotaExceeded ? (
            <div className="videosEmpty">
              <div className="noVideos">
                <div className="noVideosIcon">🎬</div>
                <div className="noVideosText">
                  Videos Temporarily Unavailable
                </div>
                <div className="noVideosSubtext">
                  We're experiencing high demand. Please check back in a little
                  while!
                </div>
              </div>
            </div>
          ) : (
            <div className="videosEmpty">
              <div className="noVideos">
                <div className="noVideosIcon">🎬</div>
                <div className="noVideosText">No Videos Found</div>
                <div className="noVideosSubtext">
                  No {activeTab} videos available for this title.
                </div>
              </div>
            </div>
          )
        ) : (
          <div className="videosGrid">
            {[...Array(4)].map((_, index) => (
              <div key={index} className="videoItem">
                {skeleton()}
              </div>
            ))}
          </div>
        )}
      </ContentWrapper>

      {showYouTubeModal && currentVideo && (
        <div className="youtubeModalOverlay" onClick={handleCloseYouTubeModal}>
          <div
            className="youtubeModalContent"
            onClick={(e) => e.stopPropagation()}
          >
            <button className="closeBtn" onClick={handleCloseYouTubeModal}>
              <AiOutlineClose />
            </button>

            <div className="youtubeModalHeader">
              <div className="channelInfo">
                <BsYoutube className="ytIcon" />
                <span>{currentVideo.channelTitle}</span>
                {isOfficialChannel(currentVideo.channelTitle) && (
                  <BsCheckCircleFill className="verifiedIcon" />
                )}
              </div>
            </div>

            <div className="youtubePlayerContainer">
              <iframe
                src={`https://www.youtube.com/embed/${currentVideo.id}?autoplay=${autoplay ? 1 : 0}&rel=0&modestbranding=1`}
                title={currentVideo.title}
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
            </div>

            <div className="youtubeModalInfo">
              {currentVideo.stats?.viewCount && (
                <div className="infoItem">
                  <span className="infoLabel">👁️ Views:</span>
                  <span className="infoValue">
                    {formatViewCount(currentVideo.stats.viewCount)}
                  </span>
                </div>
              )}
              {currentVideo.stats?.duration && (
                <div className="infoItem">
                  <span className="infoLabel">⏱️ Duration:</span>
                  <span className="infoValue">
                    {parseDuration(currentVideo.stats.duration)}
                  </span>
                </div>
              )}
              <div className="infoItem">
                <span className="infoLabel">📅 Published:</span>
                <span className="infoValue">
                  {new Date(currentVideo.publishedAt).toLocaleDateString()}
                </span>
              </div>
            </div>

            <div className="youtubeModalFooter">
              <a
                href={currentVideo.videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="watchOnYouTubeBtn"
              >
                <BsYoutube /> Watch on YouTube
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VideosSection;
