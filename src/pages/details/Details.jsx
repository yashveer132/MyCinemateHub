import React from "react";
import { useParams, useNavigate } from "react-router-dom";

import useFetch from "../../hooks/useFetch";
import ContentWrapper from "../../components/contentWrapper/ContentWrapper";
import DetailsBanner from "./detailsBanner/DetailsBanner";
import Cast from "./cast/Cast";
import Crew from "./crew/Crew";
import VideosSection from "./videosSection/VideosSection";
import ImagesSection from "./imagesSection/ImagesSection";
import Similar from "./carousels/Similar";
import Recommendation from "./carousels/Recommendation";
import WatchProviders from "./watchProviders/WatchProviders";
import Reviews from "../../components/reviews/EnhancedReviews";
import Seasons from "./seasons/Seasons";
import TranslationsSection from "./translationsSection/TranslationsSection";
import ReleaseDatesSection from "./releaseDatesSection/ReleaseDatesSection";
import SongsSection from "./songsSection/SongsSection";
import ProductionInsights from "./productionInsights/ProductionInsights";
import AwardsSection from "./awardsSection/AwardsSection";
import BingeCalculator from "./bingeCalculator/BingeCalculator";
import SeriesPulse from "./seriesPulse/SeriesPulse";

const Details = () => {
  const { mediaType, id } = useParams();
  const navigate = useNavigate();
  const { data, loading } = useFetch(`/${mediaType}/${id}/videos`);
  const { data: credits, loading: creditsLoading } = useFetch(
    `/${mediaType}/${id}/credits`,
  );
  const { data: watchProviders } = useFetch(
    `/${mediaType}/${id}/watch/providers`,
  );
  const { data: reviews } = useFetch(`/${mediaType}/${id}/reviews`);
  const { data: details, loading: detailsLoading, error: detailsError } = useFetch(
    `/${mediaType}/${id}?append_to_response=external_ids,images`,
  );

  if (!detailsLoading && (detailsError || !details)) {
    return (
      <div style={{ minHeight: "70vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "80px 20px", textAlign: "center", color: "#fff" }}>
        <h2 style={{ fontSize: "24px", marginBottom: "12px" }}>Title Not Found</h2>
        <p style={{ color: "rgba(255,255,255,0.65)", marginBottom: "24px", maxWidth: "420px" }}>
          We couldn't load details for this title. It may not exist or TMDB is temporarily unavailable.
        </p>
        <button
          onClick={() => navigate("/")}
          style={{ padding: "10px 24px", borderRadius: "8px", border: "none", background: "var(--gradient)", color: "#fff", fontWeight: 600, cursor: "pointer" }}
        >
          Back to Home
        </button>
      </div>
    );
  }

  const getOfficialTrailer = (results) => {
    if (!results || !results.length) return null;
    const official = results.find(
      (v) => v.type === "Trailer" && v.name?.toLowerCase().includes("official"),
    );
    if (official) return official;
    const trailer = results.find((v) => v.type === "Trailer");
    if (trailer) return trailer;
    const teaser = results.find((v) => v.type === "Teaser");
    if (teaser) return teaser;
    return results[0];
  };

  return (
    <div style={{ width: "100%", overflowX: "hidden" }}>
      <DetailsBanner
        video={getOfficialTrailer(data?.results)}
        crew={credits?.crew}
      />
      {mediaType === "tv" && <SeriesPulse details={details} />}
      {mediaType === "tv" && <BingeCalculator showId={id} showData={details} />}
      {mediaType === "movie" && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: "12px",
            margin: "20px 15px",
          }}
        >
          <button
            style={{
              padding: "12px 24px",
              background: "var(--pink)",
              color: "white",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
              fontSize: "1rem",
              fontWeight: "bold",
              transition: "background 0.3s",
            }}
            onClick={() => navigate(`/compare?movie1=${id}`)}
            onMouseOver={(e) =>
              (e.target.style.background = "var(--pink-hover)")
            }
            onMouseOut={(e) => (e.target.style.background = "var(--pink)")}
          >
            ⚖️ Compare Movie
          </button>
          {details?.title && (
            <button
              style={{
                padding: "12px 24px",
                background: "rgba(255, 255, 255, 0.08)",
                color: "white",
                border: "1px solid rgba(255, 255, 255, 0.2)",
                borderRadius: "8px",
                cursor: "pointer",
                fontSize: "1rem",
                fontWeight: "bold",
                transition: "all 0.3s",
              }}
              onClick={() =>
                navigate(
                  `/ai-playlists?q=${encodeURIComponent(`movies like ${details.title}`)}&type=movie`,
                )
              }
            >
              🎛️ Similar Playlist
            </button>
          )}
          {details?.belongs_to_collection && (
            <button
              style={{
                padding: "12px 24px",
                background: "var(--gradient)",
                color: "white",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer",
                fontSize: "1rem",
                fontWeight: "bold",
                transition: "opacity 0.3s",
              }}
              onClick={() =>
                navigate(`/collection/${details.belongs_to_collection.id}`)
              }
            >
              🎞️ {details.belongs_to_collection.name} →
            </button>
          )}
        </div>
      )}
      {mediaType === "tv" && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: "12px",
            margin: "20px 15px",
          }}
        >
          <button
            style={{
              padding: "12px 24px",
              background: "var(--pink)",
              color: "white",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
              fontSize: "1rem",
              fontWeight: "bold",
              transition: "background 0.3s",
            }}
            onClick={() => navigate(`/series-comparison?series1=${id}`)}
            onMouseOver={(e) =>
              (e.target.style.background = "var(--pink-hover)")
            }
            onMouseOut={(e) => (e.target.style.background = "var(--pink)")}
          >
            ⚖️ Compare Series
          </button>
          {details?.name && (
            <button
              style={{
                padding: "12px 24px",
                background: "rgba(255, 255, 255, 0.08)",
                color: "white",
                border: "1px solid rgba(255, 255, 255, 0.2)",
                borderRadius: "8px",
                cursor: "pointer",
                fontSize: "1rem",
                fontWeight: "bold",
                transition: "all 0.3s",
              }}
              onClick={() =>
                navigate(
                  `/ai-playlists?q=${encodeURIComponent(`shows like ${details.name}`)}&type=tv`,
                )
              }
            >
              🎛️ Similar Playlist
            </button>
          )}
        </div>
      )}
      <WatchProviders
        allResults={watchProviders?.results}
        genres={details?.genres}
      />
      <Cast data={credits?.cast} loading={creditsLoading} />
      <Crew data={credits?.crew} loading={creditsLoading} />
      <VideosSection data={data} loading={loading} movieDetails={details} />
      <ImagesSection
        mediaType={mediaType}
        id={id}
        prefetchedImages={details?.images}
      />
      <Reviews
        data={reviews}
        mediaType={mediaType}
        mediaId={id}
        mediaTitle={details?.title || details?.name}
        overview={details?.overview}
        releaseDate={details?.release_date || details?.first_air_date}
      />
      <SongsSection
        mediaTitle={details?.title || details?.name}
        movieDetails={details}
      />
      {mediaType === "tv" && (
        <Seasons data={details} loading={detailsLoading} />
      )}
      <ProductionInsights data={details} loading={detailsLoading} />
      {mediaType === "movie" && <ReleaseDatesSection id={id} />}
      <TranslationsSection mediaType={mediaType} id={id} />
      <AwardsSection movieDetails={details} mediaType={mediaType} />
      <Similar mediaType={mediaType} id={id} />
      <div>
        <Recommendation mediaType={mediaType} id={id} />
      </div>
    </div>
  );
};

export default Details;
