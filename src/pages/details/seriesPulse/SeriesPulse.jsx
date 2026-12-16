import React from "react";
import dayjs from "dayjs";
import ContentWrapper from "../../../components/contentWrapper/ContentWrapper";
import { generateGoogleCalendarLink } from "../../../utils/calendar";
import "./style.scss";

const SeriesPulse = ({ details }) => {
  if (!details) return null;

  const lastEp = details.last_episode_to_air;
  const nextEp = details.next_episode_to_air;
  const networks = details.networks || [];

  if (!lastEp && !nextEp && networks.length === 0) return null;

  const formatEpCode = (ep) =>
    `S${String(ep.season_number || 0).padStart(2, "0")}E${String(
      ep.episode_number || 0,
    ).padStart(2, "0")}`;

  const daysUntilNext = nextEp?.air_date
    ? dayjs(nextEp.air_date).startOf("day").diff(dayjs().startOf("day"), "day")
    : null;

  return (
    <div className="seriesPulseSection">
      <ContentWrapper>
        <div className="seriesPulseGrid">
          {lastEp && (
            <div className="pulseCard">
              <span className="pulseTag">📺 Latest Aired Episode</span>
              <h4 className="pulseTitle">
                {formatEpCode(lastEp)} • {lastEp.name}
              </h4>
              <div className="pulseMeta">
                {lastEp.air_date && (
                  <span>{dayjs(lastEp.air_date).format("MMM D, YYYY")}</span>
                )}
                {lastEp.vote_average > 0 && (
                  <span className="gold">★ {lastEp.vote_average.toFixed(1)}</span>
                )}
              </div>
            </div>
          )}

          {nextEp && (
            <div className="pulseCard pulseCard--upcoming">
              <span className="pulseTag">
                ⏳ Next Episode{" "}
                {daysUntilNext !== null && daysUntilNext >= 0
                  ? daysUntilNext === 0
                    ? "• Airs Today"
                    : `• In ${daysUntilNext}d`
                  : ""}
              </span>
              <h4 className="pulseTitle">
                {formatEpCode(nextEp)} • {nextEp.name}
              </h4>
              <div className="pulseMeta">
                {nextEp.air_date && (
                  <span>{dayjs(nextEp.air_date).format("MMM D, YYYY")}</span>
                )}
                {nextEp.air_date && (
                  <button
                    type="button"
                    className="pulseRemindBtn"
                    onClick={() => {
                      const link = generateGoogleCalendarLink({
                        title: `📺 ${details.name} — ${formatEpCode(nextEp)}: ${nextEp.name}`,
                        description:
                          nextEp.overview ||
                          `New episode of ${details.name} airing today.`,
                        location: window.location.href,
                        startDate: nextEp.air_date,
                        allDay: true,
                      });
                      if (link) window.open(link, "_blank");
                    }}
                  >
                    📅 Remind Me
                  </button>
                )}
              </div>
            </div>
          )}

          {(networks.length > 0 || details.type) && (
            <div className="pulseCard">
              <span className="pulseTag">📡 Network &amp; Format</span>
              <h4 className="pulseTitle">
                {networks.map((n) => n.name).slice(0, 2).join(" • ") || "TV Series"}
              </h4>
              <div className="pulseMeta">
                {details.type && <span>{details.type}</span>}
                <span>
                  {details.in_production ? "🟢 In Production" : "⏹️ Completed"}
                </span>
              </div>
            </div>
          )}
        </div>
      </ContentWrapper>
    </div>
  );
};

export default SeriesPulse;
