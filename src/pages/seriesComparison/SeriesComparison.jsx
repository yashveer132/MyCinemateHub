import React, { useState, useEffect, useMemo } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import useFetch from "../../hooks/useFetch";
import { fetchDataFromApi } from "../../utils/api";
import {
  fetchAwardsData,
  fetchWikidataBackground,
} from "../../utils/awardsCache";
import {
  safeBarPercent,
  formatNumber,
  formatBingeDuration,
  parseRottenTomatoes,
  parseMetacritic,
  getCertification,
  getKeyCrew,
  getAwardsStats,
  getDataSourceLabel,
  getWinner,
  computeVerdictScorecard,
} from "../../utils/comparisonHelpers";
import ComparisonSelector from "../../components/comparison/ComparisonSelector";
import VerdictScorecard from "../../components/comparison/VerdictScorecard";
import ComparisonCharts from "../../components/comparison/ComparisonCharts";
import DecisionHelper from "../../components/comparison/DecisionHelper";
import SharedDnaSection from "../../components/comparison/SharedDnaSection";
import {
  UniqueVibes,
  OverlapRecommendations,
} from "../../components/comparison/ComparisonExtras";
import TrailerFaceOff from "../../components/comparison/TrailerFaceOff";
import Img from "../../components/lazyLoadImage/Img";
import CircleRating from "../../components/circleRating/CircleRating";
import ImdbRating from "../../components/imdbRating/ImdbRating";
import ContentWrapper from "../../components/contentWrapper/ContentWrapper";
import Spinner from "../../components/spinner/Spinner";
import PosterFallback from "../../assets/no-poster.png";
import formatDate from "../../utils/formatDate";
import "./style.scss";

const APPEND_PARAMS =
  "credits,videos,watch/providers,content_ratings,keywords,external_ids,recommendations";

const fetchSeriesSeasonStats = async (series) => {
  if (!series?.id || !series?.seasons?.length) return null;
  const regularSeasons = series.seasons
    .filter((s) => s.season_number > 0)
    .slice(0, 12);
  if (regularSeasons.length === 0) return null;

  const responses = await Promise.all(
    regularSeasons.map((s) =>
      fetchDataFromApi(`/tv/${series.id}/season/${s.season_number}`).catch(
        () => null,
      ),
    ),
  );

  const seasonAvgs = [];
  let bestEpisode = null;
  let totalMinutes = 0;

  responses.forEach((seasonData, idx) => {
    const seasonNum = regularSeasons[idx].season_number;
    const episodes = seasonData?.episodes || [];
    const rated = episodes.filter((ep) => ep.vote_average > 0);
    const avg =
      rated.length > 0
        ? Number(
          (
            rated.reduce((sum, ep) => sum + ep.vote_average, 0) / rated.length
          ).toFixed(2),
        )
        : null;

    if (avg !== null) {
      seasonAvgs.push({
        seasonNumber: seasonNum,
        avg,
        eps: episodes.length,
      });
    }

    episodes.forEach((ep) => {
      if (ep.runtime) totalMinutes += ep.runtime;
      if (
        ep.vote_average > 0 &&
        (!bestEpisode || ep.vote_average > bestEpisode.vote_average)
      ) {
        bestEpisode = {
          name: ep.name,
          season: seasonNum,
          episode: ep.episode_number,
          vote_average: ep.vote_average,
        };
      }
    });
  });

  if (totalMinutes === 0 && series.number_of_episodes) {
    const avgEpLen = series.episode_run_time?.[0] || 45;
    totalMinutes = series.number_of_episodes * avgEpLen;
  }

  const overallAvg =
    seasonAvgs.length > 0
      ? seasonAvgs.reduce((sum, s) => sum + s.avg, 0) / seasonAvgs.length
      : series.vote_average || 0;

  return {
    seasonAvgs,
    overallAvg: Number(overallAvg.toFixed(2)),
    bestEpisode,
    totalMinutes,
  };
};

const SeriesComparison = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [similarSeries, setSimilarSeries] = useState([]);
  const [imdbData1, setImdbData1] = useState(null);
  const [imdbData2, setImdbData2] = useState(null);
  const [awardsData1, setAwardsData1] = useState(null);
  const [awardsData2, setAwardsData2] = useState(null);
  const [seasonStats1, setSeasonStats1] = useState(null);
  const [seasonStats2, setSeasonStats2] = useState(null);
  const [modalSlot, setModalSlot] = useState(null);

  const { url } = useSelector((state) => state.home);
  const posterUrl = url?.poster || "https://image.tmdb.org/t/p/w500";

  const id1 = searchParams.get("series1");
  const id2 = searchParams.get("series2");

  const { data: series1, loading: loading1 } = useFetch(
    id1 ? `/tv/${id1}?append_to_response=${APPEND_PARAMS}` : null,
  );
  const { data: series2, loading: loading2 } = useFetch(
    id2 ? `/tv/${id2}?append_to_response=${APPEND_PARAMS}` : null,
  );

  useEffect(() => {
    setImdbData1(null);
    setSeasonStats1(null);
  }, [id1]);

  useEffect(() => {
    setImdbData2(null);
    setSeasonStats2(null);
  }, [id2]);

  useEffect(() => {
    if (!series1?.genres?.length || id2) return;
    const genreIds = series1.genres.map((g) => g.id).join(",");
    fetchDataFromApi(
      `/discover/tv?with_genres=${genreIds}&sort_by=popularity.desc&page=1`,
    )
      .then((res) => {
        const list = (res?.results || [])
          .filter((s) => String(s.id) !== String(series1.id))
          .slice(0, 12);
        setSimilarSeries(list);
      })
      .catch(() => setSimilarSeries([]));
  }, [series1, id2]);

  useEffect(() => {
    let active = true;
    if (series1?.id && series2?.id) {
      fetchSeriesSeasonStats(series1).then((stats) => {
        if (active) setSeasonStats1(stats);
      });
      fetchSeriesSeasonStats(series2).then((stats) => {
        if (active) setSeasonStats2(stats);
      });
    }
    return () => {
      active = false;
    };
  }, [series1, series2]);

  useEffect(() => {
    let isMounted = true;
    const loadAwards = async (series, setter) => {
      if (!series?.id) {
        setter(null);
        return;
      }
      try {
        const initialData = await fetchAwardsData({
          id: series.id,
          media_type: "tv",
        });
        if (!isMounted) return;
        setter(initialData);
        if (initialData && !initialData.isComplete && initialData.imdbId) {
          const enrichedData = await fetchWikidataBackground(
            series.id,
            "tv",
            initialData.imdbId,
            initialData,
          );
          if (isMounted && enrichedData) setter(enrichedData);
        }
      } catch {
        if (isMounted) setter(null);
      }
    };
    loadAwards(series1, setAwardsData1);
    return () => {
      isMounted = false;
    };
  }, [series1]);

  useEffect(() => {
    let isMounted = true;
    const loadAwards = async (series, setter) => {
      if (!series?.id) {
        setter(null);
        return;
      }
      try {
        const initialData = await fetchAwardsData({
          id: series.id,
          media_type: "tv",
        });
        if (!isMounted) return;
        setter(initialData);
        if (initialData && !initialData.isComplete && initialData.imdbId) {
          const enrichedData = await fetchWikidataBackground(
            series.id,
            "tv",
            initialData.imdbId,
            initialData,
          );
          if (isMounted && enrichedData) setter(enrichedData);
        }
      } catch {
        if (isMounted) setter(null);
      }
    };
    loadAwards(series2, setAwardsData2);
    return () => {
      isMounted = false;
    };
  }, [series2]);

  const handleSelectPair = (newId1, newId2) => {
    setSearchParams({ series1: String(newId1), series2: String(newId2) });
  };

  const handleSelectSlot2 = (series) => {
    if (String(series.id) === String(id1)) return;
    setSearchParams({ series1: String(id1), series2: String(series.id) });
  };

  const handleModalSelect = (series) => {
    if (modalSlot === 1) {
      setSearchParams({ series1: String(series.id), series2: String(id2) });
    } else if (modalSlot === 2) {
      setSearchParams({ series1: String(id1), series2: String(series.id) });
    }
    setModalSlot(null);
  };

  const handleSwap = () => {
    if (id1 && id2) {
      setSearchParams({ series1: String(id2), series2: String(id1) });
    }
  };

  const handleReset = () => {
    setSearchParams({});
  };

  const awards1 = useMemo(() => getAwardsStats(awardsData1), [awardsData1]);
  const awards2 = useMemo(() => getAwardsStats(awardsData2), [awardsData2]);

  const seasonChartData = useMemo(() => {
    if (!series1?.name || !series2?.name) return [];
    const map1 = new Map(
      (seasonStats1?.seasonAvgs || []).map((s) => [s.seasonNumber, s.avg]),
    );
    const map2 = new Map(
      (seasonStats2?.seasonAvgs || []).map((s) => [s.seasonNumber, s.avg]),
    );
    const maxSeason = Math.max(
      ...(seasonStats1?.seasonAvgs?.map((s) => s.seasonNumber) || [0]),
      ...(seasonStats2?.seasonAvgs?.map((s) => s.seasonNumber) || [0]),
    );
    if (maxSeason <= 0) return [];
    const rows = [];
    for (let s = 1; s <= maxSeason; s++) {
      rows.push({
        season: `S${s}`,
        [series1.name]: map1.has(s) ? map1.get(s) : null,
        [series2.name]: map2.has(s) ? map2.get(s) : null,
      });
    }
    return rows;
  }, [series1, series2, seasonStats1, seasonStats2]);

  const seasonMatrixData = useMemo(() => {
    const map1 = new Map(
      (seasonStats1?.seasonAvgs || []).map((s) => [s.seasonNumber, s]),
    );
    const map2 = new Map(
      (seasonStats2?.seasonAvgs || []).map((s) => [s.seasonNumber, s]),
    );
    const maxSeason = Math.max(
      ...(seasonStats1?.seasonAvgs?.map((s) => s.seasonNumber) || [0]),
      ...(seasonStats2?.seasonAvgs?.map((s) => s.seasonNumber) || [0]),
    );
    if (maxSeason <= 0) return [];
    const rows = [];
    for (let s = 1; s <= maxSeason; s++) {
      rows.push({
        seasonNumber: s,
        avg1: map1.has(s) ? map1.get(s).avg : null,
        eps1: map1.has(s) ? map1.get(s).eps : 0,
        avg2: map2.has(s) ? map2.get(s).avg : null,
        eps2: map2.has(s) ? map2.get(s).eps : 0,
      });
    }
    return rows;
  }, [seasonStats1, seasonStats2]);

  if (!id1 && !id2) {
    return (
      <ContentWrapper>
        <div className="seriesComparison">
          <ComparisonSelector
            mode="empty"
            mediaType="tv"
            onSelectPair={handleSelectPair}
          />
        </div>
      </ContentWrapper>
    );
  }

  if (loading1 || loading2) {
    return (
      <div className="seriesComparison">
        <Spinner initial={true} />
      </div>
    );
  }

  if (id1 && !series1) {
    return (
      <ContentWrapper>
        <div className="seriesComparison">
          <div className="cmpErrorState">
            <h2>Unable to Load Series</h2>
            <p>
              We couldn&apos;t fetch details for the selected series. It may
              have been removed or there was a network issue.
            </p>
            <div className="errorActions">
              <button type="button" className="primary" onClick={handleReset}>
                Choose Another Matchup
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => navigate("/")}
              >
                Go Home
              </button>
            </div>
          </div>
        </div>
      </ContentWrapper>
    );
  }

  if (!id2) {
    return (
      <ContentWrapper>
        <div className="seriesComparison">
          <ComparisonSelector
            mode="pickSecond"
            mediaType="tv"
            item1={series1}
            similarItems={similarSeries}
            onSelectSlot2={handleSelectSlot2}
            onClearSlot1={handleReset}
          />
        </div>
      </ContentWrapper>
    );
  }

  if (String(id1) === String(id2)) {
    return (
      <ContentWrapper>
        <div className="seriesComparison">
          <div className="cmpErrorState">
            <h2>Same Series Selected Twice</h2>
            <p>
              You&apos;re currently comparing <strong>{series1.name}</strong>{" "}
              with itself. Pick a different challenger for a real showdown!
            </p>
            <div className="errorActions">
              <button
                type="button"
                className="primary"
                onClick={() => setSearchParams({ series1: String(id1) })}
              >
                Pick a Different Series 2
              </button>
              <button
                type="button"
                className="secondary"
                onClick={handleReset}
              >
                Start Fresh
              </button>
            </div>
          </div>
        </div>
      </ContentWrapper>
    );
  }

  if (!series2) {
    return (
      <ContentWrapper>
        <div className="seriesComparison">
          <div className="cmpErrorState">
            <h2>Unable to Load Second Series</h2>
            <p>We couldn&apos;t load the second series for this comparison.</p>
            <div className="errorActions">
              <button
                type="button"
                className="primary"
                onClick={() => setSearchParams({ series1: String(id1) })}
              >
                Pick Another Challenger
              </button>
              <button
                type="button"
                className="secondary"
                onClick={handleReset}
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      </ContentWrapper>
    );
  }

  const credits1 = series1.credits;
  const credits2 = series2.credits;
  const commonGenres = (series1.genres || [])
    .map((g) => g.id)
    .filter((id) => (series2.genres || []).some((g) => g.id === id));

  const cast1 = (credits1?.cast || []).slice(0, 6);
  const cast2 = (credits2?.cast || []).slice(0, 6);
  const sharedCastIds = new Set(
    cast1
      .filter((a1) => cast2.some((a2) => a2.id === a1.id))
      .map((a) => a.id),
  );

  const crew1 = getKeyCrew(credits1, "tv", series1);
  const crew2 = getKeyCrew(credits2, "tv", series2);

  const scorecard = computeVerdictScorecard({
    item1: series1,
    item2: series2,
    imdb1: imdbData1,
    imdb2: imdbData2,
    awards1,
    awards2,
    mediaType: "tv",
    seasonStats1,
    seasonStats2,
  });

  const renderSeriesCard = (
    series,
    otherSeries,
    imdbData,
    setImdbData,
    crew,
    otherCrew,
    cast,
  ) => {
    const rt = parseRottenTomatoes(imdbData?.additionalRatings?.rottenTomatoes);
    const mc = parseMetacritic(imdbData?.additionalRatings?.metacritic);
    const cert = getCertification(series, "tv");
    const isHigherRated =
      getWinner(series.vote_average, otherSeries.vote_average) === 1;

    const isSharedPerson = (personId, otherList) =>
      otherList.some((p) => p.id === personId);

    return (
      <div className="seriesCard">
        <div className="posterSection">
          <div
            className="poster"
            onClick={() => navigate(`/tv/${series.id}`)}
            style={{ cursor: "pointer" }}
            title={`View ${series.name} details`}
          >
            <Img
              src={
                series.poster_path
                  ? posterUrl + series.poster_path
                  : PosterFallback
              }
            />
            {isHigherRated && (
              <div className="winnerBadge">👑 Higher Rated</div>
            )}
          </div>

          <div className="headerInfo">
            <h2
              onClick={() => navigate(`/tv/${series.id}`)}
              style={{ cursor: "pointer" }}
            >
              {series.name}
            </h2>
            {series.tagline && (
              <p className="tagline">&ldquo;{series.tagline}&rdquo;</p>
            )}

            <div className="ratingsContainer">
              <div className="rating">
                <CircleRating
                  rating={
                    series.vote_average ? series.vote_average.toFixed(1) : 0
                  }
                  voteCount={series.vote_count}
                  showTooltip={false}
                />
                <span className="ratingText">
                  TMDB ({series.vote_count?.toLocaleString() || 0})
                </span>
              </div>
              <div className="rating">
                <ImdbRating
                  tmdbId={series.id}
                  mediaType="tv"
                  showTooltip={false}
                  onDataLoaded={setImdbData}
                />
                {imdbData?.votes && (
                  <span className="ratingText">IMDb ({imdbData.votes})</span>
                )}
              </div>
            </div>

            {(rt || mc || cert !== "NR") && (
              <div className="criticBadgesRow">
                {cert !== "NR" && (
                  <span className="criticPill criticPill--cert">{cert}</span>
                )}
                {rt && (
                  <span className="criticPill criticPill--rt">
                    🍅 RT {rt.raw}
                  </span>
                )}
                {mc && (
                  <span className="criticPill criticPill--mc">
                    MC {mc.raw}
                  </span>
                )}
              </div>
            )}

            <div className="metaInfo">
              <div className="metaItem">
                <span className="icon">📅</span>
                <span>{formatDate(series.first_air_date)}</span>
              </div>
              <div className="metaItem">
                <span className="icon">📺</span>
                <span>
                  {series.number_of_seasons || "N/A"} Season
                  {series.number_of_seasons !== 1 ? "s" : ""}
                </span>
              </div>
              <div className="metaItem">
                <span className="icon">🎬</span>
                <span>{series.number_of_episodes || "N/A"} Episodes</span>
              </div>
              <div className="metaItem">
                <span className="icon">🌍</span>
                <span>{series.origin_country?.[0] || "N/A"}</span>
              </div>
              <div className="metaItem">
                <span className="icon">📊</span>
                <span>Pop: {formatNumber(series.popularity)}</span>
              </div>
            </div>
          </div>
        </div>

        <p className="overview">
          {series.overview || "No synopsis available for this series."}
        </p>

        {crew.primary.length > 0 && (
          <div className="creatorSection">
            <h4>🎬 {crew.primaryLabel}</h4>
            <div className="crewChips">
              {crew.primary.map((c) => (
                <button
                  type="button"
                  key={c.id}
                  className={`creatorName ${isSharedPerson(c.id, otherCrew.primary)
                    ? "sharedCreator"
                    : ""
                    }`}
                  onClick={() => navigate(`/person/${c.id}`)}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {series.networks?.length > 0 && (
          <div className="networkSection">
            <h4>📺 Networks</h4>
            <div className="networksList">
              {series.networks.slice(0, 3).map((network) => (
                <span
                  key={network.id}
                  className={
                    otherSeries.networks?.some((n) => n.id === network.id)
                      ? "network sharedNetwork"
                      : "network"
                  }
                >
                  {network.name}
                </span>
              ))}
            </div>
          </div>
        )}

        {series.production_companies?.length > 0 && (
          <div className="productionSection">
            <h4>🏢 Production Companies</h4>
            <div className="companiesList">
              {series.production_companies.slice(0, 3).map((company) => (
                <span
                  key={company.id}
                  className={
                    otherSeries.production_companies?.some(
                      (c) => c.id === company.id,
                    )
                      ? "company sharedCompany"
                      : "company"
                  }
                >
                  {company.name}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="seriesInfo">
          <h4>📊 Series Details</h4>
          <div className="seriesGrid">
            <div className="seriesItem">
              <span className="label">Status</span>
              <span className="value">{series.status || "N/A"}</span>
            </div>
            <div className="seriesItem">
              <span className="label">Type</span>
              <span className="value">{series.type || "N/A"}</span>
            </div>
            <div className="seriesItem">
              <span className="label">Language</span>
              <span className="value">
                {series.original_language?.toUpperCase() || "N/A"}
              </span>
            </div>
            <div className="seriesItem">
              <span className="label">Last Air Date</span>
              <span className="value">
                {formatDate(series.last_air_date) || "N/A"}
              </span>
            </div>
          </div>
        </div>

        <div className="genresSection">
          <h4>Genres</h4>
          <div className="genresList">
            {series.genres?.length > 0 ? (
              series.genres.map((g) => (
                <span
                  key={g.id}
                  className={
                    commonGenres.includes(g.id) ? "genre commonGenre" : "genre"
                  }
                >
                  {g.name}
                </span>
              ))
            ) : (
              <span className="genre">No genres available</span>
            )}
          </div>
        </div>

        {cast.length > 0 && (
          <div className="cast">
            <h3>Top Cast</h3>
            <ul>
              {cast.map((actor) => (
                <li
                  key={actor.id}
                  className={sharedCastIds.has(actor.id) ? "sharedCast" : ""}
                  onClick={() => navigate(`/person/${actor.id}`)}
                  style={{ cursor: "pointer" }}
                >
                  {actor.name} <span style={{ opacity: 0.6 }}>as</span>{" "}
                  {actor.character || "Cast"}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  };

  return (
    <ContentWrapper>
      <div className="seriesComparison">
        <h1 className="pageTitle">Series Showdown</h1>

        <VerdictScorecard
          title1={series1.name}
          title2={series2.name}
          scorecard={scorecard}
          onSwap={handleSwap}
          onChange1={() => setModalSlot(1)}
          onChange2={() => setModalSlot(2)}
          onReset={handleReset}
        />

        <div className="comparisonContainer">
          {renderSeriesCard(
            series1,
            series2,
            imdbData1,
            setImdbData1,
            crew1,
            crew2,
            cast1,
          )}

          <div className="vsDivider">
            <div className="vsBadge">VS</div>
            <div className="vsLine"></div>
          </div>

          {renderSeriesCard(
            series2,
            series1,
            imdbData2,
            setImdbData2,
            crew2,
            crew1,
            cast2,
          )}
        </div>

        <ComparisonCharts
          title1={series1.name}
          title2={series2.name}
          seasonChartData={seasonChartData}
          seasonMatrixData={seasonMatrixData}
        />

        <div className="plannerBanner">
          <h3>⏱️ Binge-Watch Calculator &amp; Peak Episodes</h3>
          <div className="plannerGrid">
            <div className="plannerCard">
              <span className="pLabel">{series1.name} Binge Time</span>
              <span className="pValue">
                {formatBingeDuration(seasonStats1?.totalMinutes)}
              </span>
              <span className="pSub">
                {series1.number_of_episodes
                  ? `~${Math.ceil(series1.number_of_episodes / 2)} days at 2 eps/day`
                  : "Runtime N/A"}
              </span>
            </div>
            <div className="plannerCard">
              <span className="pLabel">{series2.name} Binge Time</span>
              <span className="pValue">
                {formatBingeDuration(seasonStats2?.totalMinutes)}
              </span>
              <span className="pSub">
                {series2.number_of_episodes
                  ? `~${Math.ceil(series2.number_of_episodes / 2)} days at 2 eps/day`
                  : "Runtime N/A"}
              </span>
            </div>
            {seasonStats1?.bestEpisode && (
              <div className="plannerCard">
                <span className="pLabel">{series1.name} Peak Episode</span>
                <span className="pValue">
                  ★ {seasonStats1.bestEpisode.vote_average.toFixed(1)}
                </span>
                <span className="pSub">
                  S{seasonStats1.bestEpisode.season}E
                  {seasonStats1.bestEpisode.episode}:{" "}
                  {seasonStats1.bestEpisode.name}
                </span>
              </div>
            )}
            {seasonStats2?.bestEpisode && (
              <div className="plannerCard">
                <span className="pLabel">{series2.name} Peak Episode</span>
                <span className="pValue">
                  ★ {seasonStats2.bestEpisode.vote_average.toFixed(1)}
                </span>
                <span className="pSub">
                  S{seasonStats2.bestEpisode.season}E
                  {seasonStats2.bestEpisode.episode}:{" "}
                  {seasonStats2.bestEpisode.name}
                </span>
              </div>
            )}
          </div>
        </div>

        <SharedDnaSection
          item1={series1}
          item2={series2}
          credits1={credits1}
          credits2={credits2}
          mediaType="tv"
        />

        <UniqueVibes item1={series1} item2={series2} mediaType="tv" />

        <DecisionHelper
          item1={series1}
          item2={series2}
          imdb1={imdbData1}
          imdb2={imdbData2}
          awards1={awards1}
          awards2={awards2}
          mediaType="tv"
        />

        <div className="comparisonMetrics">
          <h3>Awards &amp; Nominations Comparison</h3>

          <div className="awardsComparison">
            <div className="awardsStats">
              <div className="statCard">
                <div className="statLabel">🏆 Awards Won</div>
                <div className="statValues">
                  <div
                    className={`statValue ${getWinner(awards1.wins, awards2.wins) === 1 ? "winner" : ""
                      }`}
                  >
                    {awards1.wins}
                  </div>
                  <div className="statMovie">{series1.name}</div>
                  {awardsData1?.source && (
                    <div className="dataSource">
                      {getDataSourceLabel(awardsData1.source)}
                    </div>
                  )}
                </div>
                <div className="vs">VS</div>
                <div className="statValues">
                  <div
                    className={`statValue ${getWinner(awards2.wins, awards1.wins) === 1 ? "winner" : ""
                      }`}
                  >
                    {awards2.wins}
                  </div>
                  <div className="statMovie">{series2.name}</div>
                  {awardsData2?.source && (
                    <div className="dataSource">
                      {getDataSourceLabel(awardsData2.source)}
                    </div>
                  )}
                </div>
              </div>

              <div className="statCard">
                <div className="statLabel">📋 Nominations</div>
                <div className="statValues">
                  <div
                    className={`statValue ${getWinner(awards1.nominations, awards2.nominations) === 1
                      ? "winner"
                      : ""
                      }`}
                  >
                    {awards1.nominations}
                  </div>
                  <div className="statMovie">{series1.name}</div>
                  {awardsData1?.source && (
                    <div className="dataSource">
                      {getDataSourceLabel(awardsData1.source)}
                    </div>
                  )}
                </div>
                <div className="vs">VS</div>
                <div className="statValues">
                  <div
                    className={`statValue ${getWinner(awards2.nominations, awards1.nominations) === 1
                      ? "winner"
                      : ""
                      }`}
                  >
                    {awards2.nominations}
                  </div>
                  <div className="statMovie">{series2.name}</div>
                  {awardsData2?.source && (
                    <div className="dataSource">
                      {getDataSourceLabel(awardsData2.source)}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {(awardsData1?.summary || awardsData2?.summary) && (
              <div className="awardsDetails">
                {awardsData1?.summary && (
                  <div className="seriesAwards">
                    <h4>
                      {series1.name} Awards{" "}
                      {awardsData1?.source && (
                        <span className="sectionSource">
                          {getDataSourceLabel(awardsData1.source)}
                        </span>
                      )}
                    </h4>
                    <div className="awardsSummary">{awardsData1.summary}</div>
                  </div>
                )}

                {awardsData2?.summary && (
                  <div className="seriesAwards">
                    <h4>
                      {series2.name} Awards{" "}
                      {awardsData2?.source && (
                        <span className="sectionSource">
                          {getDataSourceLabel(awardsData2.source)}
                        </span>
                      )}
                    </h4>
                    <div className="awardsSummary">{awardsData2.summary}</div>
                  </div>
                )}
              </div>
            )}
          </div>

          <h3>Series Performance Metrics</h3>
          <div className="visualComparison">
            <div className="comparisonBars">
              <div className="metricBar">
                <span className="metricName">TMDB Rating</span>
                <div className="barContainer">
                  <div
                    className="bar bar1"
                    style={{
                      width: `${safeBarPercent(series1.vote_average, 10)}%`,
                    }}
                  >
                    <span className="barLabel">
                      {series1.vote_average?.toFixed(1) || "N/A"}
                    </span>
                  </div>
                  <div
                    className="bar bar2"
                    style={{
                      width: `${safeBarPercent(series2.vote_average, 10)}%`,
                    }}
                  >
                    <span className="barLabel">
                      {series2.vote_average?.toFixed(1) || "N/A"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="metricBar">
                <span className="metricName">Popularity</span>
                <div className="barContainer">
                  <div
                    className="bar bar1"
                    style={{
                      width: `${safeBarPercent(
                        series1.popularity,
                        Math.max(
                          series1.popularity || 0,
                          series2.popularity || 0,
                        ),
                      )}%`,
                    }}
                  >
                    <span className="barLabel">
                      {formatNumber(series1.popularity)}
                    </span>
                  </div>
                  <div
                    className="bar bar2"
                    style={{
                      width: `${safeBarPercent(
                        series2.popularity,
                        Math.max(
                          series1.popularity || 0,
                          series2.popularity || 0,
                        ),
                      )}%`,
                    }}
                  >
                    <span className="barLabel">
                      {formatNumber(series2.popularity)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="metricBar">
                <span className="metricName">Seasons</span>
                <div className="barContainer">
                  <div
                    className="bar bar1"
                    style={{
                      width: `${safeBarPercent(
                        series1.number_of_seasons,
                        Math.max(
                          series1.number_of_seasons || 0,
                          series2.number_of_seasons || 0,
                        ),
                      )}%`,
                    }}
                  >
                    <span className="barLabel">
                      {series1.number_of_seasons || 0}
                    </span>
                  </div>
                  <div
                    className="bar bar2"
                    style={{
                      width: `${safeBarPercent(
                        series2.number_of_seasons,
                        Math.max(
                          series1.number_of_seasons || 0,
                          series2.number_of_seasons || 0,
                        ),
                      )}%`,
                    }}
                  >
                    <span className="barLabel">
                      {series2.number_of_seasons || 0}
                    </span>
                  </div>
                </div>
              </div>

              <div className="metricBar">
                <span className="metricName">Episodes</span>
                <div className="barContainer">
                  <div
                    className="bar bar1"
                    style={{
                      width: `${safeBarPercent(
                        series1.number_of_episodes,
                        Math.max(
                          series1.number_of_episodes || 0,
                          series2.number_of_episodes || 0,
                        ),
                      )}%`,
                    }}
                  >
                    <span className="barLabel">
                      {formatNumber(series1.number_of_episodes)}
                    </span>
                  </div>
                  <div
                    className="bar bar2"
                    style={{
                      width: `${safeBarPercent(
                        series2.number_of_episodes,
                        Math.max(
                          series1.number_of_episodes || 0,
                          series2.number_of_episodes || 0,
                        ),
                      )}%`,
                    }}
                  >
                    <span className="barLabel">
                      {formatNumber(series2.number_of_episodes)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="metricBar">
                <span className="metricName">Vote Count</span>
                <div className="barContainer">
                  <div
                    className="bar bar1"
                    style={{
                      width: `${safeBarPercent(
                        series1.vote_count,
                        Math.max(
                          series1.vote_count || 0,
                          series2.vote_count || 0,
                        ),
                      )}%`,
                    }}
                  >
                    <span className="barLabel">
                      {formatNumber(series1.vote_count)}
                    </span>
                  </div>
                  <div
                    className="bar bar2"
                    style={{
                      width: `${safeBarPercent(
                        series2.vote_count,
                        Math.max(
                          series1.vote_count || 0,
                          series2.vote_count || 0,
                        ),
                      )}%`,
                    }}
                  >
                    <span className="barLabel">
                      {formatNumber(series2.vote_count)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="barLegend">
                <div className="legendItem">
                  <span className="legendColor bar1Color"></span>
                  <span>{series1.name}</span>
                </div>
                <div className="legendItem">
                  <span className="legendColor bar2Color"></span>
                  <span>{series2.name}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <TrailerFaceOff item1={series1} item2={series2} />

        <OverlapRecommendations item1={series1} item2={series2} mediaType="tv" />

        {modalSlot && (
          <ComparisonSelector
            mode="modal"
            mediaType="tv"
            excludeId={modalSlot === 1 ? id2 : id1}
            onSelectSlot2={handleModalSelect}
            onCloseModal={() => setModalSlot(null)}
          />
        )}
      </div>
    </ContentWrapper>
  );
};

export default SeriesComparison;
