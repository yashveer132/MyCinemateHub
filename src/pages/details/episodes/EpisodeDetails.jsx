import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useSelector } from "react-redux";

import { fetchDataFromApi } from "../../../utils/api";
import ContentWrapper from "../../../components/contentWrapper/ContentWrapper";
import Spinner from "../../../components/spinner/Spinner";
import VideoPopup from "../../../components/videoPopup/VideoPopup";
import avatar from "../../../assets/avatar.png";
import "./style-details.scss";

const EpisodeDetails = () => {
  const { tvId, seasonNumber, episodeNumber } = useParams();
  const navigate = useNavigate();
  const { url } = useSelector((state) => state.home);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showVideoPopup, setShowVideoPopup] = useState(false);
  const [videoId, setVideoId] = useState(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    let cancelled = false;
    setLoading(true);
    setData(null);

    fetchDataFromApi(
      `/tv/${tvId}/season/${seasonNumber}/episode/${episodeNumber}`,
      { append_to_response: "videos,images,external_ids" },
    )
      .then((res) => {
        if (!cancelled) {
          setData(res || null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setData(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [tvId, seasonNumber, episodeNumber]);

  const handleVideoPlay = (videoKey) => {
    setVideoId(videoKey);
    setShowVideoPopup(true);
  };

  const formatRuntime = (runtime) => {
    if (!runtime) return "";
    return `${runtime} min`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return "TBA";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="episodeDetailsPage">
        <ContentWrapper>
          <Spinner initial={true} />
        </ContentWrapper>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="episodeDetailsPage">
        <ContentWrapper>
          <div style={{ marginBottom: "20px" }}>
            <button
              type="button"
              onClick={() => navigate(`/tv/${tvId}`)}
              style={{
                padding: "8px 16px",
                borderRadius: "999px",
                border: "1px solid rgba(255,255,255,0.2)",
                background: "rgba(255,255,255,0.08)",
                color: "#fff",
                fontWeight: 600,
                cursor: "pointer",
                fontSize: "13px",
              }}
            >
              ← Back to Series
            </button>
          </div>
          <div className="errorMessage">
            <h2>Episode not found</h2>
            <p>The requested episode could not be found.</p>
          </div>
        </ContentWrapper>
      </div>
    );
  }

  const backdropBase = url?.backdrop || "https://image.tmdb.org/t/p/w780";
  const profileBase = url?.profile || "https://image.tmdb.org/t/p/w185";
  const videosData = data.videos;
  const imagesData = data.images;
  const externalIdsData = data.external_ids;

  return (
    <div className="episodeDetailsPage">
      <ContentWrapper>
        <div className="episodeDetailsContent">
          <div style={{ marginBottom: "20px" }}>
            <button
              type="button"
              onClick={() => navigate(`/tv/${tvId}`)}
              style={{
                padding: "8px 16px",
                borderRadius: "999px",
                border: "1px solid rgba(255,255,255,0.2)",
                background: "rgba(255,255,255,0.08)",
                color: "#fff",
                fontWeight: 600,
                cursor: "pointer",
                fontSize: "13px",
              }}
            >
              ← Back to Series
            </button>
          </div>

          <div className="episodeHeader">
            <div className="episodePoster">
              <img
                src={
                  data.still_path
                    ? backdropBase + data.still_path
                    : avatar
                }
                alt={data.name}
                onError={(e) => {
                  e.target.src = avatar;
                }}
              />
            </div>
            <div className="episodeInfo">
              <h1 className="episodeTitle">{data.name}</h1>
              <div className="episodeMeta">
                <span className="seasonEpisode">
                  Season {seasonNumber}, Episode {episodeNumber}
                </span>
                <span className="airDate">{formatDate(data.air_date)}</span>
                {data.runtime && (
                  <span className="runtime">{formatRuntime(data.runtime)}</span>
                )}
                {data.vote_average > 0 && (
                  <span className="rating">
                    ⭐ {data.vote_average.toFixed(1)}
                  </span>
                )}
              </div>
              {data.overview && (
                <div className="episodeOverview">
                  <h3 className="centeredTitle">Overview</h3>
                  <p>{data.overview}</p>
                </div>
              )}
            </div>
          </div>

          {data.guest_stars && data.guest_stars.length > 0 && (
            <div className="guestStarsSection">
              <h3 className="centeredTitle">Guest Stars</h3>
              <div className="guestStarsList">
                {data.guest_stars.slice(0, 10).map((star) => (
                  <div key={star.id} className="guestStar">
                    <img
                      src={
                        star.profile_path
                          ? profileBase + star.profile_path
                          : avatar
                      }
                      alt={star.name}
                      onError={(e) => {
                        e.target.src = avatar;
                      }}
                    />
                    <div className="starInfo">
                      <span className="starName">
                        <Link to={`/person/${star.id}`} className="personLink">
                          {star.name}
                        </Link>
                      </span>
                      <span className="starCharacter">{star.character}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.crew && data.crew.length > 0 && (
            <div className="crewSection">
              <h3 className="centeredTitle">Crew</h3>
              <div className="crewList">
                {data.crew.slice(0, 8).map((member, index) => (
                  <div key={`${member.id}-${index}`} className="crewMember">
                    <span className="memberName">
                      <Link to={`/person/${member.id}`} className="personLink">
                        {member.name}
                      </Link>
                    </span>
                    <span className="memberJob">{member.job}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {videosData?.results && videosData.results.length > 0 && (
            <div className="videosSection">
              <h3 className="centeredTitle">Videos</h3>
              <div className="videosList">
                {videosData.results.slice(0, 6).map((video) => (
                  <div
                    key={video.id}
                    className="videoItem"
                    onClick={() => handleVideoPlay(video.key)}
                  >
                    <div className="videoThumbnail">
                      <img
                        src={`https://img.youtube.com/vi/${video.key}/hqdefault.jpg`}
                        alt={video.name}
                      />
                      <div className="playIcon">
                        <span>▶</span>
                      </div>
                    </div>
                    <div className="videoInfo">
                      <h4>{video.name}</h4>
                      <span className="videoType">{video.type}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {imagesData?.stills && imagesData.stills.length > 0 && (
            <div className="imagesSection">
              <h3 className="centeredTitle">Episode Images</h3>
              <div className="imagesList">
                {imagesData.stills.slice(0, 8).map((image, index) => (
                  <div key={index} className="imageItem">
                    <img
                      src={backdropBase + image.file_path}
                      alt={`Episode still ${index + 1}`}
                      loading="lazy"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {externalIdsData &&
            (externalIdsData.imdb_id ||
              externalIdsData.tvdb_id ||
              externalIdsData.tvrage_id) && (
              <div className="externalIdsSection">
                <h3 className="centeredTitle">External Links</h3>
                <div className="externalLinks">
                  {externalIdsData.imdb_id && (
                    <a
                      href={`https://www.imdb.com/title/${externalIdsData.imdb_id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="externalLink"
                    >
                      <span className="linkIcon">🎬</span>
                      <span>IMDB</span>
                    </a>
                  )}
                  {externalIdsData.tvdb_id && (
                    <a
                      href={`https://www.thetvdb.com/?id=${externalIdsData.tvdb_id}&tab=episode`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="externalLink"
                    >
                      <span className="linkIcon">📺</span>
                      <span>TVDB</span>
                    </a>
                  )}
                  {externalIdsData.tvrage_id && (
                    <a
                      href={`https://www.tvrage.com/shows/id-${externalIdsData.tvrage_id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="externalLink"
                    >
                      <span className="linkIcon">📺</span>
                      <span>TVRage</span>
                    </a>
                  )}
                </div>
              </div>
            )}
        </div>
      </ContentWrapper>

      <VideoPopup
        show={showVideoPopup}
        setShow={setShowVideoPopup}
        videoId={videoId}
        setVideoId={setVideoId}
      />
    </div>
  );
};

export default EpisodeDetails;
