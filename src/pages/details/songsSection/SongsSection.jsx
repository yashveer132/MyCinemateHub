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
  searchMovieSoundtrack,
  searchSoundtrackTracks,
  formatViewCount,
  parseDuration,
  isYouTubeConfigured,
} from "../../../utils/features/youtubeSoundtrack";

const SongsSection = ({ mediaTitle, movieDetails }) => {
  const [soundtracks, setSoundtracks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("albums");
  const [tracks, setTracks] = useState([]);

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

    const loadSoundtracks = async () => {
      if (mediaTitle && isYouTubeConfigured()) {
        setLoading(true);
        try {
          const releaseDate =
            movieDetails?.release_date || movieDetails?.first_air_date;
          const releaseYear = releaseDate
            ? new Date(releaseDate).getFullYear().toString()
            : "";

          const composer =
            movieDetails?.credits?.crew?.find(
              (person) => person.job === "Original Music Composer",
            )?.name || "";

          const [albumResults, trackResults] = await Promise.all([
            searchMovieSoundtrack(mediaTitle, releaseYear, composer),
            searchSoundtrackTracks(mediaTitle, releaseYear),
          ]);

          if (isMounted) {
            setSoundtracks(Array.isArray(albumResults) ? albumResults : []);
            setTracks(Array.isArray(trackResults) ? trackResults : []);
          }
        } catch (error) {
          console.error("[SOUNDTRACK] Failed to load soundtracks:", error);
        } finally {
          if (isMounted) {
            setLoading(false);
          }
        }
      }
    };

    loadSoundtracks();

    return () => {
      isMounted = false;
    };
  }, [mediaTitle, movieDetails]);

  useEffect(() => {
    const container = carouselContainer.current;
    if (container && (soundtracks.length > 0 || tracks.length > 0)) {
      const timer = setTimeout(checkScrollPosition, 100);

      container.addEventListener("scroll", checkScrollPosition);
      window.addEventListener("resize", checkScrollPosition);

      return () => {
        clearTimeout(timer);
        container.removeEventListener("scroll", checkScrollPosition);
        window.removeEventListener("resize", checkScrollPosition);
      };
    }
  }, [soundtracks, tracks, loading, activeTab]);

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
      official.includes("records") ||
      official.includes("music")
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
      <div className="songsSection">
        <ContentWrapper>
          <div className="sectionHeading">🎵 Movie Soundtracks</div>
          <div className="albumsEmpty">
            <div className="noAlbums">
              <div className="noAlbumsIcon">⚠️</div>
              <div className="noAlbumsText">YouTube API Not Configured</div>
              <div className="noAlbumsSubtext">
                Please add VITE_YOUTUBE_API_KEY to your .env file
              </div>
            </div>
          </div>
        </ContentWrapper>
      </div>
    );
  }

  const showQuotaExceeded =
    !loading && soundtracks.length === 0 && tracks.length === 0;

  const currentItems = activeTab === "albums" ? soundtracks : tracks;

  return (
    <div className="songsSection">
      <ContentWrapper>
        <div className="sectionHeading">🎵 Movie Soundtracks</div>

        <div className="soundtrackTabs">
          <button
            className={`tabButton ${activeTab === "albums" ? "active" : ""}`}
            onClick={() => setActiveTab("albums")}
          >
            🎼 Full Albums
            {soundtracks.length > 0 && (
              <span className="tabCount">{soundtracks.length}</span>
            )}
          </button>
          <button
            className={`tabButton ${activeTab === "tracks" ? "active" : ""}`}
            onClick={() => setActiveTab("tracks")}
          >
            🎵 Individual Tracks
            {tracks.length > 0 && (
              <span className="tabCount">{tracks.length}</span>
            )}
          </button>
        </div>

        {!loading ? (
          currentItems && currentItems.length > 0 ? (
            <div className="albumsCarouselWrapper">
              <BsFillArrowLeftCircleFill
                className={`carouselLeftNav arrow ${!showLeftArrow ? "disabled" : ""}`}
                onClick={() => navigate("left")}
              />
              <BsFillArrowRightCircleFill
                className={`carouselRighttNav arrow ${!showRightArrow ? "disabled" : ""}`}
                onClick={() => navigate("right")}
              />
              <div className="albumsGrid" ref={carouselContainer}>
                {currentItems.map((item, index) => (
                  <div
                    key={item.id}
                    className="albumItem youtubeVideoItem"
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
                      <div className="albumTitle" title={item.title}>
                        {item.title}
                      </div>
                      <div className="albumArtist">
                        <BsYoutube className="ytChannelIcon" />
                        {item.channelTitle}
                      </div>
                      {item.stats?.viewCount && (
                        <div className="albumMeta">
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
            <div className="albumsEmpty">
              <div className="noAlbums">
                <div className="noAlbumsIcon">🎵</div>
                <div className="noAlbumsText">
                  Soundtracks Temporarily Unavailable
                </div>
                <div className="noAlbumsSubtext">
                  We're experiencing high demand. Please check back in a little
                  while!
                </div>
              </div>
            </div>
          ) : (
            <div className="albumsEmpty">
              <div className="noAlbums">
                <div className="noAlbumsIcon">🎵</div>
                <div className="noAlbumsText">No Soundtracks Found</div>
                <div className="noAlbumsSubtext">
                  No official soundtrack videos available for this title.
                </div>
              </div>
            </div>
          )
        ) : (
          <div className="albumsGrid">
            {[...Array(4)].map((_, index) => (
              <div key={index} className="albumItem">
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

export default SongsSection;
