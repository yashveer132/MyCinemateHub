import React, { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import ContentWrapper from "../../components/contentWrapper/ContentWrapper";
import useFetch from "../../hooks/useFetch";
import {
  searchMovieInterviews,
  searchBehindTheScenes,
  searchPodcasts,
  isYouTubeConfigured,
} from "../../utils/features/youtubeApi";
import Img from "../../components/lazyLoadImage/Img";
import "./style.scss";

const Interviews = () => {
  const { mediaType, id } = useParams();
  const { data, loading } = useFetch(`/${mediaType}/${id}`);
  const { data: credits } = useFetch(`/${mediaType}/${id}/credits`);
  const { url } = useSelector((state) => state.home);

  const [interviews, setInterviews] = useState([]);
  const [bts, setBts] = useState([]);
  const [podcasts, setPodcasts] = useState([]);
  const [activeTab, setActiveTab] = useState("interviews");
  const [videosLoading, setVideosLoading] = useState(false);
  const [apiConfigured, setApiConfigured] = useState(true);

  useEffect(() => {
    setApiConfigured(isYouTubeConfigured());
  }, []);

  useEffect(() => {
    const loadVideos = async () => {
      if (!data || !apiConfigured) return;

      setVideosLoading(true);
      try {
        const title = data.title || data.name;
        const year = data.release_date
          ? new Date(data.release_date).getFullYear()
          : data.first_air_date
            ? new Date(data.first_air_date).getFullYear()
            : "";
        const director = credits?.crew?.find((c) => c.job === "Director");

        const [interviewResults, btsResults, podcastResults] =
          await Promise.all([
            searchMovieInterviews(title, director?.name || ""),
            searchBehindTheScenes(title, year.toString()),
            searchPodcasts(title),
          ]);

        setInterviews(Array.isArray(interviewResults) ? interviewResults : []);
        setBts(Array.isArray(btsResults) ? btsResults : []);
        setPodcasts(Array.isArray(podcastResults) ? podcastResults : []);
      } catch (error) {
        console.error("Error loading videos:", error);
      } finally {
        setVideosLoading(false);
      }
    };

    loadVideos();
  }, [data, credits, apiConfigured]);

  const currentVideos =
    activeTab === "interviews"
      ? interviews
      : activeTab === "bts"
        ? bts
        : podcasts;

  if (!apiConfigured) {
    return (
      <div className="interviewsPage">
        <ContentWrapper>
          <div className="pageHeader">
            <h1 className="pageTitle">🎤 Interviews, Podcasts & BTS</h1>
            <p className="pageSubtitle">
              Deep dives into {data?.title || data?.name || "this content"}
            </p>
          </div>
          <div className="configWarning">
            <div className="warningIcon">⚠️</div>
            <div className="warningContent">
              <h3>YouTube API Not Configured</h3>
              <p>
                To use this feature, you need to add a YouTube Data API key to
                your environment variables.
              </p>
              <ol>
                <li>
                  Get a free API key from{" "}
                  <a
                    href="https://console.cloud.google.com/apis/credentials"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Google Cloud Console
                  </a>
                </li>
                <li>
                  Add <code>VITE_YOUTUBE_API_KEY=your_key_here</code> to your{" "}
                  <code>.env</code> file
                </li>
                <li>Restart the development server</li>
              </ol>
              <p className="note">
                Free tier includes 10,000 requests per day - more than enough!
              </p>
            </div>
          </div>
        </ContentWrapper>
      </div>
    );
  }

  return (
    <div className="interviewsPage">
      <ContentWrapper>
        <div className="pageHeader">
          <div className="headerContent">
            {data?.poster_path && (
              <div className="posterThumb">
                <Img src={url.backdrop + data.poster_path} />
              </div>
            )}
            <div className="headerText">
              <h1 className="pageTitle">
                {data?.title || data?.name || (loading ? "Loading..." : "Title Not Found")}
              </h1>
              <p className="pageSubtitle">
                🎤 Interviews, Behind-the-Scenes & Podcasts
              </p>
            </div>
          </div>
        </div>

        <div className="tabsContainer">
          <button
            className={`tab ${activeTab === "interviews" ? "active" : ""}`}
            onClick={() => setActiveTab("interviews")}
          >
            🎬 Interviews
            <span className="count">({interviews.length})</span>
          </button>
          <button
            className={`tab ${activeTab === "bts" ? "active" : ""}`}
            onClick={() => setActiveTab("bts")}
          >
            🎥 Behind-the-Scenes
            <span className="count">({bts.length})</span>
          </button>
          <button
            className={`tab ${activeTab === "podcasts" ? "active" : ""}`}
            onClick={() => setActiveTab("podcasts")}
          >
            🎙️ Podcasts
            <span className="count">({podcasts.length})</span>
          </button>
        </div>

        {videosLoading && !loading ? (
          <div className="loadingState">
            <div className="spinner"></div>
            <p>Finding amazing content...</p>
          </div>
        ) : currentVideos.length > 0 ? (
          <div className="videosGrid">
            {currentVideos.map((video) => (
              <a
                key={video.id}
                href={video.videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="videoCard"
              >
                <div className="thumbnailWrapper">
                  <img
                    src={video.thumbnailHigh || video.thumbnail}
                    alt={video.title}
                    className="thumbnail"
                  />
                  <div className="playOverlay">
                    <div className="playIcon">▶</div>
                  </div>
                </div>
                <div className="videoInfo">
                  <h3 className="videoTitle">{video.title}</h3>
                  <p className="channelName">{video.channelTitle}</p>
                  <p className="publishDate">
                    {new Date(video.publishedAt).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </p>
                </div>
              </a>
            ))}
          </div>
        ) : (
          <div className="emptyState">
            <div className="emptyIcon">🔍</div>
            <h3>No {activeTab} found</h3>
            <p>
              We couldn't find any {activeTab} for this{" "}
              {mediaType === "movie" ? "movie" : "series"} at the moment.
            </p>
          </div>
        )}
      </ContentWrapper>
    </div>
  );
};

export default Interviews;
