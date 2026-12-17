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
  formatCurrency,
  formatNumber,
  formatRuntime,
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
  "credits,videos,watch/providers,release_dates,keywords,external_ids,recommendations";

const MovieComparison = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [similarMovies, setSimilarMovies] = useState([]);
  const [imdbData1, setImdbData1] = useState(null);
  const [imdbData2, setImdbData2] = useState(null);
  const [awardsData1, setAwardsData1] = useState(null);
  const [awardsData2, setAwardsData2] = useState(null);
  const [modalSlot, setModalSlot] = useState(null);

  const { url } = useSelector((state) => state.home);
  const posterUrl = url?.poster || "https://image.tmdb.org/t/p/w500";

  const id1 = searchParams.get("movie1");
  const id2 = searchParams.get("movie2");

  const { data: movie1, loading: loading1 } = useFetch(
    id1 ? `/movie/${id1}?append_to_response=${APPEND_PARAMS}` : null,
  );
  const { data: movie2, loading: loading2 } = useFetch(
    id2 ? `/movie/${id2}?append_to_response=${APPEND_PARAMS}` : null,
  );

  useEffect(() => {
    setImdbData1(null);
  }, [id1]);

  useEffect(() => {
    setImdbData2(null);
  }, [id2]);

  useEffect(() => {
    if (!movie1?.genres?.length || id2) return;
    const genreIds = movie1.genres.map((g) => g.id).join(",");
    fetchDataFromApi(
      `/discover/movie?with_genres=${genreIds}&sort_by=popularity.desc&page=1`,
    )
      .then((res) => {
        const list = (res?.results || [])
          .filter((m) => String(m.id) !== String(movie1.id))
          .slice(0, 12);
        setSimilarMovies(list);
      })
      .catch(() => setSimilarMovies([]));
  }, [movie1, id2]);

  useEffect(() => {
    let isMounted = true;
    const loadAwards = async (movie, setter) => {
      if (!movie?.id) {
        setter(null);
        return;
      }
      try {
        const initialData = await fetchAwardsData({
          id: movie.id,
          media_type: "movie",
        });
        if (!isMounted) return;
        setter(initialData);
        if (initialData && !initialData.isComplete && initialData.imdbId) {
          const enrichedData = await fetchWikidataBackground(
            movie.id,
            "movie",
            initialData.imdbId,
            initialData,
          );
          if (isMounted && enrichedData) setter(enrichedData);
        }
      } catch {
        if (isMounted) setter(null);
      }
    };
    loadAwards(movie1, setAwardsData1);
    return () => {
      isMounted = false;
    };
  }, [movie1]);

  useEffect(() => {
    let isMounted = true;
    const loadAwards = async (movie, setter) => {
      if (!movie?.id) {
        setter(null);
        return;
      }
      try {
        const initialData = await fetchAwardsData({
          id: movie.id,
          media_type: "movie",
        });
        if (!isMounted) return;
        setter(initialData);
        if (initialData && !initialData.isComplete && initialData.imdbId) {
          const enrichedData = await fetchWikidataBackground(
            movie.id,
            "movie",
            initialData.imdbId,
            initialData,
          );
          if (isMounted && enrichedData) setter(enrichedData);
        }
      } catch {
        if (isMounted) setter(null);
      }
    };
    loadAwards(movie2, setAwardsData2);
    return () => {
      isMounted = false;
    };
  }, [movie2]);

  const handleSelectPair = (newId1, newId2) => {
    setSearchParams({ movie1: String(newId1), movie2: String(newId2) });
  };

  const handleSelectSlot2 = (movie) => {
    if (String(movie.id) === String(id1)) return;
    setSearchParams({ movie1: String(id1), movie2: String(movie.id) });
  };

  const handleModalSelect = (movie) => {
    if (modalSlot === 1) {
      setSearchParams({ movie1: String(movie.id), movie2: String(id2) });
    } else if (modalSlot === 2) {
      setSearchParams({ movie1: String(id1), movie2: String(movie.id) });
    }
    setModalSlot(null);
  };

  const handleSwap = () => {
    if (id1 && id2) {
      setSearchParams({ movie1: String(id2), movie2: String(id1) });
    }
  };

  const handleReset = () => {
    setSearchParams({});
  };

  const awards1 = useMemo(() => getAwardsStats(awardsData1), [awardsData1]);
  const awards2 = useMemo(() => getAwardsStats(awardsData2), [awardsData2]);

  if (!id1 && !id2) {
    return (
      <ContentWrapper>
        <div className="movieComparison">
          <ComparisonSelector
            mode="empty"
            mediaType="movie"
            onSelectPair={handleSelectPair}
          />
        </div>
      </ContentWrapper>
    );
  }

  if (loading1 || loading2) {
    return (
      <div className="movieComparison">
        <Spinner initial={true} />
      </div>
    );
  }

  if (id1 && !movie1) {
    return (
      <ContentWrapper>
        <div className="movieComparison">
          <div className="cmpErrorState">
            <h2>Unable to Load Movie</h2>
            <p>
              We couldn&apos;t fetch details for the selected movie. It may have
              been removed or there was a network issue.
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
        <div className="movieComparison">
          <ComparisonSelector
            mode="pickSecond"
            mediaType="movie"
            item1={movie1}
            similarItems={similarMovies}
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
        <div className="movieComparison">
          <div className="cmpErrorState">
            <h2>Same Movie Selected Twice</h2>
            <p>
              You&apos;re currently comparing <strong>{movie1.title}</strong>{" "}
              with itself. Pick a different challenger for a real showdown!
            </p>
            <div className="errorActions">
              <button
                type="button"
                className="primary"
                onClick={() => setSearchParams({ movie1: String(id1) })}
              >
                Pick a Different Movie 2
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

  if (!movie2) {
    return (
      <ContentWrapper>
        <div className="movieComparison">
          <div className="cmpErrorState">
            <h2>Unable to Load Second Movie</h2>
            <p>
              We couldn&apos;t load the second movie for this comparison.
            </p>
            <div className="errorActions">
              <button
                type="button"
                className="primary"
                onClick={() => setSearchParams({ movie1: String(id1) })}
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

  const credits1 = movie1.credits;
  const credits2 = movie2.credits;
  const commonGenres = (movie1.genres || [])
    .map((g) => g.id)
    .filter((id) => (movie2.genres || []).some((g) => g.id === id));

  const cast1 = (credits1?.cast || []).slice(0, 6);
  const cast2 = (credits2?.cast || []).slice(0, 6);
  const sharedCastIds = new Set(
    cast1
      .filter((a1) => cast2.some((a2) => a2.id === a1.id))
      .map((a) => a.id),
  );

  const crew1 = getKeyCrew(credits1, "movie", movie1);
  const crew2 = getKeyCrew(credits2, "movie", movie2);

  const profit1 = (movie1.revenue || 0) - (movie1.budget || 0);
  const profit2 = (movie2.revenue || 0) - (movie2.budget || 0);
  const roi1 =
    movie1.budget > 0 && movie1.revenue > 0
      ? Math.round(((movie1.revenue - movie1.budget) / movie1.budget) * 100)
      : null;
  const roi2 =
    movie2.budget > 0 && movie2.revenue > 0
      ? Math.round(((movie2.revenue - movie2.budget) / movie2.budget) * 100)
      : null;

  const scorecard = computeVerdictScorecard({
    item1: movie1,
    item2: movie2,
    imdb1: imdbData1,
    imdb2: imdbData2,
    awards1,
    awards2,
    mediaType: "movie",
  });

  const combinedRuntime = (movie1.runtime || 0) + (movie2.runtime || 0);
  const costPerMin1 =
    movie1.budget > 0 && movie1.runtime > 0
      ? movie1.budget / movie1.runtime
      : 0;
  const costPerMin2 =
    movie2.budget > 0 && movie2.runtime > 0
      ? movie2.budget / movie2.runtime
      : 0;

  const renderMovieCard = (
    movie,
    otherMovie,
    imdbData,
    setImdbData,
    crew,
    otherCrew,
    cast,
    profit,
    otherProfit,
    roi,
    otherRoi,
  ) => {
    const rt = parseRottenTomatoes(imdbData?.additionalRatings?.rottenTomatoes);
    const mc = parseMetacritic(imdbData?.additionalRatings?.metacritic);
    const cert = getCertification(movie, "movie");
    const isHigherRated =
      getWinner(movie.vote_average, otherMovie.vote_average) === 1;

    const isSharedPerson = (personId, otherList) =>
      otherList.some((p) => p.id === personId);

    return (
      <div className="movieCard">
        <div className="posterSection">
          <div
            className="poster"
            onClick={() => navigate(`/movie/${movie.id}`)}
            style={{ cursor: "pointer" }}
            title={`View ${movie.title} details`}
          >
            <Img
              src={
                movie.poster_path
                  ? posterUrl + movie.poster_path
                  : PosterFallback
              }
            />
            {isHigherRated && (
              <div className="winnerBadge">👑 Higher Rated</div>
            )}
          </div>

          <div className="headerInfo">
            <h2
              onClick={() => navigate(`/movie/${movie.id}`)}
              style={{ cursor: "pointer" }}
            >
              {movie.title}
            </h2>
            {movie.tagline && <p className="tagline">&ldquo;{movie.tagline}&rdquo;</p>}

            <div className="ratingsContainer">
              <div className="rating">
                <CircleRating
                  rating={movie.vote_average ? movie.vote_average.toFixed(1) : 0}
                  voteCount={movie.vote_count}
                  showTooltip={false}
                />
                <span className="ratingText">
                  TMDB ({movie.vote_count?.toLocaleString() || 0})
                </span>
              </div>
              <div className="rating">
                <ImdbRating
                  tmdbId={movie.id}
                  mediaType="movie"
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
                <span>{formatDate(movie.release_date)}</span>
              </div>
              <div className="metaItem">
                <span className="icon">⏱️</span>
                <span>{formatRuntime(movie.runtime)}</span>
              </div>
              <div className="metaItem">
                <span className="icon">🌍</span>
                <span>{movie.original_language?.toUpperCase() || "N/A"}</span>
              </div>
              <div className="metaItem">
                <span className="icon">📊</span>
                <span>Pop: {formatNumber(movie.popularity)}</span>
              </div>
            </div>
          </div>
        </div>

        <p className="overview">
          {movie.overview || "No synopsis available for this movie."}
        </p>

        {crew.primary.length > 0 && (
          <div className="directorSection">
            <h4>🎬 {crew.primaryLabel}</h4>
            <div className="crewChips">
              {crew.primary.map((d) => (
                <button
                  type="button"
                  key={d.id}
                  className={`directorName ${isSharedPerson(d.id, otherCrew.primary)
                    ? "sharedDirector"
                    : ""
                    }`}
                  onClick={() => navigate(`/person/${d.id}`)}
                >
                  {d.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {(crew.writers.length > 0 || crew.composers.length > 0) && (
          <div className="subCrewRow">
            {crew.writers.length > 0 && (
              <div className="subCrewItem">
                <span className="subCrewLabel">✍️ Writers</span>
                <span className="subCrewVal">
                  {crew.writers.map((w) => w.name).join(", ")}
                </span>
              </div>
            )}
            {crew.composers.length > 0 && (
              <div className="subCrewItem">
                <span className="subCrewLabel">🎵 Music</span>
                <span className="subCrewVal">
                  {crew.composers.map((c) => c.name).join(", ")}
                </span>
              </div>
            )}
          </div>
        )}

        {movie.production_companies?.length > 0 && (
          <div className="productionSection">
            <h4>🏢 Production Companies</h4>
            <div className="companiesList">
              {movie.production_companies.slice(0, 3).map((company) => (
                <span
                  key={company.id}
                  className={
                    otherMovie.production_companies?.some(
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

        <div className="financialSection">
          <h4>💰 Financial Performance</h4>
          <div className="financialGrid financialGrid--4">
            <div className="financialItem">
              <span className="label">Budget</span>
              <span className="value">{formatCurrency(movie.budget)}</span>
            </div>
            <div className="financialItem">
              <span className="label">Revenue</span>
              <span
                className={`value ${getWinner(movie.revenue, otherMovie.revenue) === 1
                  ? "winner"
                  : ""
                  }`}
              >
                {formatCurrency(movie.revenue)}
              </span>
            </div>
            <div className="financialItem">
              <span className="label">Profit</span>
              <span
                className={`value ${getWinner(profit, otherProfit) === 1 ? "winner" : ""
                  }`}
              >
                {movie.revenue > 0 && movie.budget > 0
                  ? formatCurrency(profit)
                  : "N/A"}
              </span>
            </div>
            <div className="financialItem">
              <span className="label">ROI</span>
              <span
                className={`value ${roi !== null && getWinner(roi, otherRoi ?? -9999) === 1
                  ? "winner"
                  : ""
                  }`}
              >
                {roi !== null ? `${roi > 0 ? "+" : ""}${roi}%` : "N/A"}
              </span>
            </div>
          </div>
        </div>

        <div className="genresSection">
          <h4>Genres</h4>
          <div className="genresList">
            {movie.genres?.length > 0 ? (
              movie.genres.map((g) => (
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
      <div className="movieComparison">
        <h1 className="pageTitle">Movie Showdown</h1>

        <VerdictScorecard
          title1={movie1.title}
          title2={movie2.title}
          scorecard={scorecard}
          onSwap={handleSwap}
          onChange1={() => setModalSlot(1)}
          onChange2={() => setModalSlot(2)}
          onReset={handleReset}
        />

        <div className="comparisonContainer">
          {renderMovieCard(
            movie1,
            movie2,
            imdbData1,
            setImdbData1,
            crew1,
            crew2,
            cast1,
            profit1,
            profit2,
            roi1,
            roi2,
          )}

          <div className="vsDivider">
            <div className="vsBadge">VS</div>
            <div className="vsLine"></div>
          </div>

          {renderMovieCard(
            movie2,
            movie1,
            imdbData2,
            setImdbData2,
            crew2,
            crew1,
            cast2,
            profit2,
            profit1,
            roi2,
            roi1,
          )}
        </div>

        {combinedRuntime > 0 && (
          <div className="plannerBanner">
            <h3>🍿 Double-Feature Night &amp; Production Efficiency</h3>
            <div className="plannerGrid">
              <div className="plannerCard">
                <span className="pLabel">Combined Watch Time</span>
                <span className="pValue">{formatRuntime(combinedRuntime)}</span>
                <span className="pSub">
                  {formatRuntime(combinedRuntime + 15)} with 15m intermission
                </span>
              </div>
              <div className="plannerCard">
                <span className="pLabel">Runtime Difference</span>
                <span className="pValue">
                  {movie1.runtime && movie2.runtime
                    ? `${Math.abs(movie1.runtime - movie2.runtime)} min`
                    : "N/A"}
                </span>
                <span className="pSub">
                  {movie1.runtime === movie2.runtime
                    ? "Exact same length"
                    : movie1.runtime > movie2.runtime
                      ? `${movie1.title} is longer`
                      : `${movie2.title} is longer`}
                </span>
              </div>
              <div className="plannerCard">
                <span className="pLabel">{movie1.title} Cost/Min</span>
                <span className="pValue">
                  {costPerMin1 > 0 ? formatCurrency(costPerMin1) : "N/A"}
                </span>
                <span className="pSub">Production spend per minute</span>
              </div>
              <div className="plannerCard">
                <span className="pLabel">{movie2.title} Cost/Min</span>
                <span className="pValue">
                  {costPerMin2 > 0 ? formatCurrency(costPerMin2) : "N/A"}
                </span>
                <span className="pSub">Production spend per minute</span>
              </div>
            </div>
          </div>
        )}

        <SharedDnaSection
          item1={movie1}
          item2={movie2}
          credits1={credits1}
          credits2={credits2}
          mediaType="movie"
        />

        <UniqueVibes item1={movie1} item2={movie2} mediaType="movie" />

        <DecisionHelper
          item1={movie1}
          item2={movie2}
          imdb1={imdbData1}
          imdb2={imdbData2}
          awards1={awards1}
          awards2={awards2}
          mediaType="movie"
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
                  <div className="statMovie">{movie1.title}</div>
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
                  <div className="statMovie">{movie2.title}</div>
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
                  <div className="statMovie">{movie1.title}</div>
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
                  <div className="statMovie">{movie2.title}</div>
                  {awardsData2?.source && (
                    <div className="dataSource">
                      {getDataSourceLabel(awardsData2.source)}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {(awardsData1?.awards?.length > 0 ||
              awardsData2?.awards?.length > 0) && (
                <div className="awardsDetails">
                  {awardsData1?.awards?.length > 0 && (
                    <div className="movieAwards">
                      <h4>
                        {movie1.title} Awards{" "}
                        {awardsData1?.source && (
                          <span className="sectionSource">
                            {getDataSourceLabel(awardsData1.source)}
                          </span>
                        )}
                      </h4>
                      <div className="awardsList">
                        {awardsData1.awards.slice(0, 5).map((award, index) => (
                          <div key={index} className="awardItem">
                            <div className="awardName">{award.award}</div>
                            <div
                              className={`awardResult ${(award.result || "").toLowerCase()}`}
                            >
                              {award.result}
                            </div>
                            <div className="awardCategory">{award.category}</div>
                            <div className="awardYear">{award.year}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {awardsData2?.awards?.length > 0 && (
                    <div className="movieAwards">
                      <h4>
                        {movie2.title} Awards{" "}
                        {awardsData2?.source && (
                          <span className="sectionSource">
                            {getDataSourceLabel(awardsData2.source)}
                          </span>
                        )}
                      </h4>
                      <div className="awardsList">
                        {awardsData2.awards.slice(0, 5).map((award, index) => (
                          <div key={index} className="awardItem">
                            <div className="awardName">{award.award}</div>
                            <div
                              className={`awardResult ${(award.result || "").toLowerCase()}`}
                            >
                              {award.result}
                            </div>
                            <div className="awardCategory">{award.category}</div>
                            <div className="awardYear">{award.year}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
          </div>

          <h3>Head-to-Head Metric Bars</h3>
          <div className="visualComparison">
            <div className="comparisonBars">
              <div className="metricBar">
                <span className="metricName">TMDB Rating</span>
                <div className="barContainer">
                  <div
                    className="bar bar1"
                    style={{
                      width: `${safeBarPercent(movie1.vote_average, 10)}%`,
                    }}
                  >
                    <span className="barLabel">
                      {movie1.vote_average?.toFixed(1) || "N/A"}
                    </span>
                  </div>
                  <div
                    className="bar bar2"
                    style={{
                      width: `${safeBarPercent(movie2.vote_average, 10)}%`,
                    }}
                  >
                    <span className="barLabel">
                      {movie2.vote_average?.toFixed(1) || "N/A"}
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
                        movie1.popularity,
                        Math.max(movie1.popularity || 0, movie2.popularity || 0),
                      )}%`,
                    }}
                  >
                    <span className="barLabel">
                      {formatNumber(movie1.popularity)}
                    </span>
                  </div>
                  <div
                    className="bar bar2"
                    style={{
                      width: `${safeBarPercent(
                        movie2.popularity,
                        Math.max(movie1.popularity || 0, movie2.popularity || 0),
                      )}%`,
                    }}
                  >
                    <span className="barLabel">
                      {formatNumber(movie2.popularity)}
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
                        movie1.vote_count,
                        Math.max(movie1.vote_count || 0, movie2.vote_count || 0),
                      )}%`,
                    }}
                  >
                    <span className="barLabel">
                      {formatNumber(movie1.vote_count)}
                    </span>
                  </div>
                  <div
                    className="bar bar2"
                    style={{
                      width: `${safeBarPercent(
                        movie2.vote_count,
                        Math.max(movie1.vote_count || 0, movie2.vote_count || 0),
                      )}%`,
                    }}
                  >
                    <span className="barLabel">
                      {formatNumber(movie2.vote_count)}
                    </span>
                  </div>
                </div>
              </div>

              {(movie1.revenue > 0 || movie2.revenue > 0) && (
                <div className="metricBar">
                  <span className="metricName">Revenue</span>
                  <div className="barContainer">
                    <div
                      className="bar bar1"
                      style={{
                        width: `${safeBarPercent(
                          movie1.revenue,
                          Math.max(movie1.revenue || 0, movie2.revenue || 0),
                        )}%`,
                      }}
                    >
                      <span className="barLabel">
                        {formatCurrency(movie1.revenue)}
                      </span>
                    </div>
                    <div
                      className="bar bar2"
                      style={{
                        width: `${safeBarPercent(
                          movie2.revenue,
                          Math.max(movie1.revenue || 0, movie2.revenue || 0),
                        )}%`,
                      }}
                    >
                      <span className="barLabel">
                        {formatCurrency(movie2.revenue)}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {(movie1.budget > 0 || movie2.budget > 0) && (
                <div className="metricBar">
                  <span className="metricName">Budget</span>
                  <div className="barContainer">
                    <div
                      className="bar bar1"
                      style={{
                        width: `${safeBarPercent(
                          movie1.budget,
                          Math.max(movie1.budget || 0, movie2.budget || 0),
                        )}%`,
                      }}
                    >
                      <span className="barLabel">
                        {formatCurrency(movie1.budget)}
                      </span>
                    </div>
                    <div
                      className="bar bar2"
                      style={{
                        width: `${safeBarPercent(
                          movie2.budget,
                          Math.max(movie1.budget || 0, movie2.budget || 0),
                        )}%`,
                      }}
                    >
                      <span className="barLabel">
                        {formatCurrency(movie2.budget)}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {(movie1.runtime > 0 || movie2.runtime > 0) && (
                <div className="metricBar">
                  <span className="metricName">Runtime</span>
                  <div className="barContainer">
                    <div
                      className="bar bar1"
                      style={{
                        width: `${safeBarPercent(
                          movie1.runtime,
                          Math.max(movie1.runtime || 0, movie2.runtime || 0),
                        )}%`,
                      }}
                    >
                      <span className="barLabel">
                        {formatRuntime(movie1.runtime)}
                      </span>
                    </div>
                    <div
                      className="bar bar2"
                      style={{
                        width: `${safeBarPercent(
                          movie2.runtime,
                          Math.max(movie1.runtime || 0, movie2.runtime || 0),
                        )}%`,
                      }}
                    >
                      <span className="barLabel">
                        {formatRuntime(movie2.runtime)}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="barLegend">
                <div className="legendItem">
                  <span className="legendColor bar1Color"></span>
                  <span>{movie1.title}</span>
                </div>
                <div className="legendItem">
                  <span className="legendColor bar2Color"></span>
                  <span>{movie2.title}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <TrailerFaceOff item1={movie1} item2={movie2} />

        <OverlapRecommendations item1={movie1} item2={movie2} mediaType="movie" />

        {modalSlot && (
          <ComparisonSelector
            mode="modal"
            mediaType="movie"
            excludeId={modalSlot === 1 ? id2 : id1}
            onSelectSlot2={handleModalSelect}
            onCloseModal={() => setModalSlot(null)}
          />
        )}
      </div>
    </ContentWrapper>
  );
};

export default MovieComparison;
