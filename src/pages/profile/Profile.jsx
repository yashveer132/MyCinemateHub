import React, { useMemo, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  FaHeart,
  FaBookmark,
  FaCheck,
  FaUser,
  FaArrowRight,
  FaRobot,
  FaMagic,
  FaDownload,
  FaFilm,
} from "react-icons/fa";

import "./style.scss";
import ContentWrapper from "../../components/contentWrapper/ContentWrapper";
import Carousel from "../../components/carousel/Carousel";
import WatchedCarousel from "../../components/watchedCarousel/WatchedCarousel";
import {
  getAIInsightsWithRecommendations,
  getCachedInsights,
  computeInsightsInput,
} from "../../utils/aiInsights";
import { exportUserData } from "../../utils/userPreferences";
import StatisticsSection from "./StatisticsSection";

const Profile = () => {
  const userState = useSelector((state) => state.user);
  const { favorites = [], watchLater = [], watched = [] } = userState || {};
  const { url } = useSelector((state) => state.home);
  const navigate = useNavigate();

  const libraryRef = useRef(null);
  const aiRef = useRef(null);

  const [activeTab, setActiveTab] = useState(() => {
    if (watched.length > 0) return "watched";
    if (favorites.length > 0) return "favorites";
    return "watchLater";
  });
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiData, setAiData] = useState(null);

  const allItems = useMemo(
    () => [...favorites, ...watchLater, ...watched],
    [favorites, watchLater, watched],
  );

  const personaLabel = useMemo(() => {
    if (aiData?.insights?.tasteProfile?.vibe?.length) {
      return aiData.insights.tasteProfile.vibe.slice(0, 2).join(" · ");
    }
    if (allItems.length === 0) return "New Explorer";
    const summary = computeInsightsInput(favorites, watchLater, watched);
    const topGenre = summary.topGenresByName?.[0];
    const isSeriesFan = summary.mediaSplit.tv > summary.mediaSplit.movie;
    if (topGenre) {
      return `${topGenre} ${isSeriesFan ? "Series Fan" : "Enthusiast"}`;
    }
    return isSeriesFan ? "Series Binger" : "Film Enthusiast";
  }, [aiData, allItems.length, favorites, watchLater, watched]);

  React.useEffect(() => {
    const cached = getCachedInsights(favorites, watchLater, watched, "auto");
    if (cached) {
      setAiData(cached);
    }
  }, [favorites, watchLater, watched]);

  const scrollToSection = (ref) => {
    if (ref.current) {
      const offsetTop = ref.current.offsetTop - 90;
      window.scrollTo({
        top: offsetTop,
        behavior: "smooth",
      });
    }
  };

  const handleStatClick = (tabKey) => {
    setActiveTab(tabKey);
    scrollToSection(libraryRef);
  };

  const generateInsights = async () => {
    setAiError("");
    setAiLoading(true);
    try {
      if (allItems.length === 0) {
        setAiError(
          "Add items to Favorites, Watch Later, or Watched to generate insights.",
        );
        setTimeout(() => scrollToSection(aiRef), 50);
        return;
      }
      const res = await getAIInsightsWithRecommendations(
        favorites,
        watchLater,
        watched,
        { mediaType: "auto" },
      );
      if (!res) throw new Error("Failed to generate insights");
      setAiData(res);
      setTimeout(() => scrollToSection(aiRef), 50);
    } catch (e) {
      setAiError(e?.message || "Something went wrong");
    } finally {
      setAiLoading(false);
    }
  };

  const EmptyState = ({ icon, title, description }) => {
    return (
      <div className="emptyState">
        <div className="emptyIcon">{icon}</div>
        <h3 className="emptyTitle">{title}</h3>
        <p className="emptyDescription">{description}</p>
        <div className="emptyActions">
          <button
            className="emptyAction"
            onClick={() => navigate("/explore/movie")}
          >
            Browse Movies
            <FaArrowRight />
          </button>
          <button
            className="emptyAction"
            onClick={() => navigate("/explore/tv")}
          >
            Explore TV Shows
            <FaArrowRight />
          </button>
        </div>
      </div>
    );
  };

  const libraryTabs = [
    {
      key: "watched",
      label: "Watched",
      icon: <FaCheck />,
      data: watched,
      isWatched: true,
      empty: {
        icon: <FaCheck />,
        title: "No Watched Items",
        description:
          "Keep track of what you've watched by marking items as complete. Build your viewing history and discover patterns in your taste!",
      },
    },
    {
      key: "favorites",
      label: "My Favorites",
      icon: <FaHeart />,
      data: favorites,
      isWatched: false,
      empty: {
        icon: <FaHeart />,
        title: "No Favorites Yet",
        description:
          "Start building your collection by adding movies and TV shows to your favorites. Click the heart icon on any movie card to get started!",
      },
    },
    {
      key: "watchLater",
      label: "Watch Later",
      icon: <FaBookmark />,
      data: watchLater,
      isWatched: false,
      empty: {
        icon: <FaBookmark />,
        title: "Watch Later List is Empty",
        description:
          "Save movies and TV shows you want to watch later. Never forget about that interesting title you discovered!",
      },
    },
  ];

  const currentTab =
    libraryTabs.find((t) => t.key === activeTab) || libraryTabs[0];

  return (
    <div className="profilePage">
      <ContentWrapper>
        <div className="profileHeader">
          <div className="profileInfo">
            <div className="profileAvatar">
              <FaUser />
            </div>
            <div className="profileDetails">
              <div className="profileTitleRow">
                <h1 className="profileTitle">My Profile</h1>
                <span className="personaPill">
                  <FaFilm /> {personaLabel}
                </span>
              </div>
              <p className="profileSubtitle">
                Your personal cinema vault, taste DNA & viewing analytics
              </p>
              {allItems.length > 0 && (
                <button
                  type="button"
                  className="exportBtn"
                  onClick={() =>
                    exportUserData({ favorites, watchLater, watched })
                  }
                  title="Download your profile lists and stats as JSON"
                >
                  <FaDownload /> Export Backup
                </button>
              )}
            </div>
          </div>

          <div className="profileStats">
            <div
              className={`statItem ${activeTab === "watched" ? "activeStat" : ""}`}
              onClick={() => handleStatClick("watched")}
            >
              <span className="statNumber">{watched.length}</span>
              <span className="statLabel">Watched</span>
            </div>
            <div
              className={`statItem ${activeTab === "favorites" ? "activeStat" : ""}`}
              onClick={() => handleStatClick("favorites")}
            >
              <span className="statNumber">{favorites.length}</span>
              <span className="statLabel">Favorites</span>
            </div>
            <div
              className={`statItem ${activeTab === "watchLater" ? "activeStat" : ""}`}
              onClick={() => handleStatClick("watchLater")}
            >
              <span className="statNumber">{watchLater.length}</span>
              <span className="statLabel">Watch Later</span>
            </div>
          </div>
        </div>
      </ContentWrapper>

      <div ref={libraryRef} className="carouselSection librarySection">
        <ContentWrapper>
          <div className="libraryTabsBar">
            {libraryTabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                className={`libraryTab ${activeTab === tab.key ? "active" : ""}`}
                onClick={() => setActiveTab(tab.key)}
              >
                <span className="tabIcon">{tab.icon}</span>
                <span>{tab.label}</span>
                <span className="tabCount">{tab.data.length}</span>
              </button>
            ))}
          </div>

          {currentTab.data.length > 0 ? (
            currentTab.isWatched ? (
              <WatchedCarousel
                data={currentTab.data}
                loading={false}
                url={url}
              />
            ) : (
              <Carousel
                data={currentTab.data}
                loading={false}
                showWatchedDate={false}
              />
            )
          ) : (
            <EmptyState {...currentTab.empty} />
          )}
        </ContentWrapper>
      </div>

      <div ref={aiRef} className="profileSection aiInsightsSection">
        <ContentWrapper>
          <div className="sectionHeader">
            <div className="sectionTitleWrapper">
              <div className="sectionIcon">
                <FaRobot />
              </div>
              <span className="sectionTitle">AI Insights</span>
            </div>
          </div>

          <div className="aiInsightsToolbar">
            <button
              type="button"
              className="generateBtn"
              disabled={aiLoading}
              onClick={generateInsights}
              title="Generate AI insights"
            >
              {aiLoading ? (
                <>
                  <span className="loader" /> Generating...
                </>
              ) : (
                <>
                  <FaMagic />{" "}
                  {aiData ? "Refresh AI Insights" : "Generate AI Insights"}
                </>
              )}
            </button>
            {aiError && <div className="aiError">{aiError}</div>}
          </div>

          {aiLoading ? (
            <div className="aiInsightsLoading">
              <div className="aiBrainIcon">🤖</div>
              <h3>Analyzing your watch history...</h3>
              <p>
                Gemini is scanning your favorites, watched titles, and ratings
                to synthesize your taste profile.
              </p>
              <div className="pulseLoader">
                <div className="double-bounce1"></div>
                <div className="double-bounce2"></div>
              </div>
            </div>
          ) : aiData ? (
            <div className="aiInsightsContent">
              <div className="insightsSummary">
                <h3>Your Taste Overview</h3>
                <p className="summaryText">{aiData?.insights?.summary}</p>
                <div className="tasteBadges">
                  {(aiData?.insights?.tasteProfile?.vibe || []).map((v) => (
                    <span key={v} className="badge">
                      {v}
                    </span>
                  ))}
                  {aiData?.insights?.tasteProfile?.pace && (
                    <span className="badge subtle">
                      Pace: {aiData.insights.tasteProfile.pace}
                    </span>
                  )}
                </div>
                {!!(aiData?.insights?.topGenres || []).length && (
                  <div className="topGenres">
                    <span className="label">Top genres:</span>
                    {(aiData?.insights?.topGenres || []).slice(0, 5).map((g) => (
                      <span key={g} className="genre">
                        {g}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {(aiData?.insights?.creatorLeanings?.directors?.length > 0 ||
                aiData?.insights?.creatorLeanings?.actors?.length > 0) && (
                  <div className="creatorLeanings">
                    {aiData.insights.creatorLeanings?.directors?.length > 0 && (
                      <div className="creatorGroup">
                        <div className="creatorLabel">
                          Directors you lean toward:
                        </div>
                        <div className="creatorChips">
                          {aiData.insights.creatorLeanings.directors
                            .slice(0, 6)
                            .map((d) => (
                              <span className="chip" key={d}>
                                {d}
                              </span>
                            ))}
                        </div>
                      </div>
                    )}
                    {aiData.insights.creatorLeanings?.actors?.length > 0 && (
                      <div className="creatorGroup">
                        <div className="creatorLabel">Actors you favor:</div>
                        <div className="creatorChips">
                          {aiData.insights.creatorLeanings.actors
                            .slice(0, 6)
                            .map((a) => (
                              <span className="chip" key={a}>
                                {a}
                              </span>
                            ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

              <div className="recommendations">
                <Carousel
                  data={aiData.recommended || []}
                  loading={false}
                  endpoint="movie"
                  title="You might like"
                />
              </div>
            </div>
          ) : (
            <div className="emptyState">
              <div className="emptyIcon">
                <FaRobot />
              </div>
              <h3 className="emptyTitle">Get AI-powered taste insights</h3>
              <p className="emptyDescription">
                We'll analyze your favorites, watch later, and watched lists to
                surface what you love and recommend new titles. Click the button
                above to generate when you're ready.
              </p>
            </div>
          )}
        </ContentWrapper>
      </div>

      <StatisticsSection favorites={favorites} watched={watched} />
    </div>
  );
};

export default Profile;
