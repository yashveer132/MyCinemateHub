import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { fetchDataFromApi } from "../../../utils/api";
import ContentWrapper from "../../../components/contentWrapper/ContentWrapper";
import { generateGoogleCalendarLink } from "../../../utils/calendar";
import Episodes from "../episodes/Episodes";
import "./style.scss";

const BingeCalculator = ({ showId, showData }) => {
  const [seasonData, setSeasonData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalMinutes, setTotalMinutes] = useState(0);
  const [selectedSpeed, setSelectedSpeed] = useState(1);
  const [hoursPerDay, setHoursPerDay] = useState(3);
  const [modalSeason, setModalSeason] = useState(null);

  useEffect(() => {
    if (!modalSeason) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e) => {
      if (e.key === "Escape") setModalSeason(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [modalSeason]);

  useEffect(() => {
    const fetchAllSeasonsData = async () => {
      if (!showId || !showData?.seasons) {
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const seasonsToFetch = showData.seasons.filter(
          (season) => season.season_number > 0,
        );

        const seasonPromises = seasonsToFetch.map((season) =>
          fetchDataFromApi(`/tv/${showId}/season/${season.season_number}`),
        );

        const seasonsDetails = await Promise.all(seasonPromises);

        const fallbackRuntime = showData?.episode_run_time?.[0] || 0;
        const processedSeasons = seasonsDetails
          .filter(Boolean)
          .map((seasonDetail) => {
          const episodes = seasonDetail.episodes || [];
          const totalRuntime = episodes.reduce((sum, episode) => {
            return sum + (episode.runtime || fallbackRuntime);
          }, 0);

          return {
            seasonNumber: seasonDetail.season_number,
            name: seasonDetail.name,
            episodeCount: episodes.length,
            totalMinutes: totalRuntime,
            averageEpisodeRuntime:
              episodes.length > 0
                ? Math.round(totalRuntime / episodes.length)
                : 0,
            poster: seasonDetail.poster_path,
            airDate: seasonDetail.air_date,
          };
        });

        setSeasonData(processedSeasons);

        const grandTotal = processedSeasons.reduce(
          (sum, season) => sum + season.totalMinutes,
          0,
        );
        setTotalMinutes(grandTotal);
      } catch (error) {
        console.error("Error fetching season data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchAllSeasonsData();
  }, [showId, showData]);

  const formatTime = (minutes, speed = 1) => {
    const adjustedMinutes = Math.round(minutes / speed);
    const days = Math.floor(adjustedMinutes / 1440);
    const hours = Math.floor((adjustedMinutes % 1440) / 60);
    const mins = adjustedMinutes % 60;

    const parts = [];
    if (days > 0) parts.push(`${days}d`);
    if (hours > 0) parts.push(`${hours}h`);
    if (mins > 0 || parts.length === 0) parts.push(`${mins}m`);

    return parts.join(" ");
  };

  const formatDetailedTime = (minutes, speed = 1) => {
    const adjustedMinutes = Math.round(minutes / speed);
    const days = Math.floor(adjustedMinutes / 1440);
    const hours = Math.floor((adjustedMinutes % 1440) / 60);
    const mins = adjustedMinutes % 60;

    const parts = [];
    if (days > 0) parts.push(`${days} ${days === 1 ? "day" : "days"}`);
    if (hours > 0) parts.push(`${hours} ${hours === 1 ? "hour" : "hours"}`);
    if (mins > 0 || parts.length === 0)
      parts.push(`${mins} ${mins === 1 ? "minute" : "minutes"}`);

    return parts.join(", ");
  };

  const getEstimatedCompletionTime = (minutes, speed, dailyHours = hoursPerDay) => {
    const totalHours = minutes / 60 / speed;
    const days = Math.max(1, Math.ceil(totalHours / dailyHours));
    return days;
  };

  const getFinishDateLabel = (minutes, speed, dailyHours = hoursPerDay) => {
    const days = getEstimatedCompletionTime(minutes, speed, dailyHours);
    const finish = new Date();
    finish.setDate(finish.getDate() + days);
    return finish.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const skeleton = () => (
    <div className="skeletonWrapper">
      <div className="skeletonCard">
        <div className="skeletonTitle skeleton"></div>
        <div className="skeletonText skeleton"></div>
        <div className="skeletonText skeleton"></div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="bingeCalculator">
        <ContentWrapper>
          <div className="sectionHeading">
            <span className="icon">⏱️</span>
            Binge Calculator
          </div>
          <div className="loadingContainer">
            {skeleton()}
            {skeleton()}
            {skeleton()}
          </div>
        </ContentWrapper>
      </div>
    );
  }

  if (!seasonData || seasonData.length === 0) {
    return null;
  }

  const speedOptions = [
    { value: 1, label: "1x", description: "Normal Speed" },
    { value: 1.25, label: "1.25x", description: "Slightly Faster" },
    { value: 1.5, label: "1.5x", description: "Fast" },
    { value: 1.75, label: "1.75x", description: "Very Fast" },
    { value: 2, label: "2x", description: "Lightning Fast" },
  ];

  return (
    <div className="bingeCalculator">
      <ContentWrapper>
        <div className="sectionHeading">
          <span className="icon">⏱️</span>
          Binge Calculator
          <span className="subtitle">
            Plan your perfect binge-watching session
          </span>
        </div>

        <div className="speedSelector">
          <div className="speedLabel">Playback Speed:</div>
          <div className="speedOptions">
            {speedOptions.map((option) => (
              <button
                key={option.value}
                className={`speedButton ${
                  selectedSpeed === option.value ? "active" : ""
                }`}
                onClick={() => setSelectedSpeed(option.value)}
              >
                <span className="speedValue">{option.label}</span>
                <span className="speedDesc">{option.description}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="totalTimeCard">
          <div className="totalTimeContent">
            <div className="totalTimeLabel">Total Watch Time</div>
            <div className="totalTimeValue">
              {formatDetailedTime(totalMinutes, selectedSpeed)}
            </div>
            {selectedSpeed > 1 && totalMinutes > 0 && (
              <div className="timeSavedBadge">
                ⚡ You save{" "}
                {formatTime(
                  totalMinutes - Math.round(totalMinutes / selectedSpeed),
                  1,
                )}{" "}
                at {selectedSpeed}x
              </div>
            )}
            <div className="dailyPaceSelector">
              <span className="paceLabel">Daily Pace:</span>
              {[
                { hrs: 1, label: "1h/day (Casual)" },
                { hrs: 2, label: "2h/day (Steady)" },
                { hrs: 3, label: "3h/day (Binge)" },
                { hrs: 5, label: "5h/day (Marathon)" },
              ].map((p) => (
                <button
                  type="button"
                  key={p.hrs}
                  className={`paceChip ${hoursPerDay === p.hrs ? "active" : ""}`}
                  onClick={() => setHoursPerDay(p.hrs)}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="totalTimeStats">
              <div className="statItem">
                <span className="statIcon">📺</span>
                <span className="statValue">
                  {seasonData.reduce((sum, s) => sum + s.episodeCount, 0)}
                </span>
                <span className="statLabel">Episodes</span>
              </div>
              <div className="statItem">
                <span className="statIcon">🎬</span>
                <span className="statValue">{seasonData.length}</span>
                <span className="statLabel">Seasons</span>
              </div>
              <div className="statItem">
                <span className="statIcon">📅</span>
                <span className="statValue">
                  {getEstimatedCompletionTime(totalMinutes, selectedSpeed)}d
                </span>
                <span className="statLabel">
                  Finish by {getFinishDateLabel(totalMinutes, selectedSpeed)}
                </span>
              </div>
            </div>
            <div className="calendarSyncAction">
              <button
                type="button"
                className="calendarSyncBtn"
                onClick={() => {
                  const totalEpisodes = seasonData.reduce(
                    (sum, s) => sum + s.episodeCount,
                    0,
                  );
                  const estimatedDays = getEstimatedCompletionTime(
                    totalMinutes,
                    selectedSpeed,
                  );
                  const description =
                    `Binge-watching plan for ${showData.name}!\n\n` +
                    `• Seasons: ${seasonData.length}\n` +
                    `• Total Episodes: ${totalEpisodes}\n` +
                    `• Total Runtime: ${formatDetailedTime(totalMinutes, selectedSpeed)}\n` +
                    `• Binge Pace: ${estimatedDays} days (${hoursPerDay}h/day, finish by ${getFinishDateLabel(totalMinutes, selectedSpeed)})\n\n` +
                    `Generated via Cinemate. Happy Bingeing! 🍿`;

                  const startDate = new Date().toISOString().split("T")[0];
                  const endDate = new Date(
                    Date.now() + estimatedDays * 86400000,
                  )
                    .toISOString()
                    .split("T")[0];
                  const link = generateGoogleCalendarLink({
                    title: `🍿 Binge Session: ${showData.name}`,
                    description,
                    location: window.location.href,
                    startDate,
                    endDate,
                    allDay: true,
                  });

                  if (link) window.open(link, "_blank");
                }}
              >
                📅 Schedule Binge Session
              </button>
            </div>
          </div>
        </div>

        <div className="seasonsGrid">
          {seasonData.map((season, index) => (
            <div
              key={season.seasonNumber}
              className="seasonCard"
              style={{
                "--animation-delay": `${index * 0.1}s`,
                cursor: "pointer",
              }}
              onClick={() => setModalSeason(season)}
              title={`View Season ${season.seasonNumber} episodes`}
            >
              <div className="seasonHeader">
                <div className="seasonNumber">Season {season.seasonNumber}</div>
                <div className="seasonEpisodes">
                  {season.episodeCount} episodes
                </div>
              </div>
              <div className="seasonBody">
                <div className="seasonTime">
                  <div className="timeIcon">⏰</div>
                  <div className="timeDetails">
                    <div className="mainTime">
                      {formatTime(season.totalMinutes, selectedSpeed)}
                    </div>
                    <div className="timeBreakdown">
                      {formatDetailedTime(season.totalMinutes, selectedSpeed)}
                    </div>
                  </div>
                </div>
                <div className="seasonMeta">
                  <div className="metaItem">
                    <span className="metaIcon">📊</span>
                    <span className="metaText">
                      Avg:{" "}
                      {Math.round(season.averageEpisodeRuntime / selectedSpeed)}{" "}
                      min/ep
                    </span>
                  </div>
                  {season.airDate && (
                    <div className="metaItem">
                      <span className="metaIcon">📅</span>
                      <span className="metaText">
                        {new Date(season.airDate).getFullYear()}
                      </span>
                    </div>
                  )}
                </div>
              </div>
              <div className="seasonProgress">
                <div
                  className="progressBar"
                  style={{
                    width: `${totalMinutes > 0 ? (season.totalMinutes / totalMinutes) * 100 : 0}%`,
                  }}
                ></div>
              </div>
              <div className="seasonPercentage">
                {totalMinutes > 0 ? ((season.totalMinutes / totalMinutes) * 100).toFixed(1) : "0.0"}% of
                total
              </div>
            </div>
          ))}
        </div>
      </ContentWrapper>
      {modalSeason &&
        createPortal(
          <div
            className="episodesModalOverlay"
            onClick={() => setModalSeason(null)}
          >
            <div
              className="episodesModal"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                className="episodesModalClose"
                onClick={() => setModalSeason(null)}
                aria-label="Close episodes"
              >
                ✕
              </button>
              <Episodes
                tvId={showId}
                seasonNumber={modalSeason.seasonNumber}
                seasonData={{ episode_count: modalSeason.episodeCount }}
              />
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};

export default BingeCalculator;
