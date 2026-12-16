import React, { useState, useRef, useEffect } from "react";
import {
  BsFillArrowLeftCircleFill,
  BsFillArrowRightCircleFill,
} from "react-icons/bs";
import { AiOutlineClose } from "react-icons/ai";
import useFetch from "../../../hooks/useFetch";
import ContentWrapper from "../../../components/contentWrapper/ContentWrapper";
import useCarouselScroll from "../../../hooks/useCarouselScroll";
import "./style.scss";

const ImagesSection = ({ mediaType, id, prefetchedImages }) => {
  const { data: fetchedImages, loading } = useFetch(
    prefetchedImages ? null : `/${mediaType}/${id}/images`,
  );
  const data = prefetchedImages || fetchedImages;
  const [activeTab, setActiveTab] = useState("backdrops");
  const [lightboxImg, setLightboxImg] = useState(null);
  const scrollRef = useRef();

  const backdrops = (data?.backdrops || []).slice(0, 20);
  const posters = (data?.posters || []).slice(0, 16);
  const logos = (data?.logos || []).slice(0, 10);

  useEffect(() => {
    if (backdrops.length > 0) setActiveTab("backdrops");
    else if (posters.length > 0) setActiveTab("posters");
    else if (logos.length > 0) setActiveTab("logos");
  }, [id, backdrops.length, posters.length, logos.length]);

  const currentImages =
    activeTab === "posters"
      ? posters
      : activeTab === "logos"
        ? logos
        : backdrops;

  const { showLeftArrow, showRightArrow } = useCarouselScroll(scrollRef, [
    currentImages,
    activeTab,
    loading,
  ]);

  if (
    loading !== "loading..." &&
    backdrops.length === 0 &&
    posters.length === 0 &&
    logos.length === 0
  ) {
    return null;
  }

  const baseUrl = "https://image.tmdb.org/t/p/w780";
  const origBaseUrl = "https://image.tmdb.org/t/p/original";

  const scroll = (dir) => {
    const c = scrollRef.current;
    if (!c) return;
    c.scrollBy({
      left: dir === "left" ? -c.clientWidth * 0.8 : c.clientWidth * 0.8,
      behavior: "smooth",
    });
  };

  return (
    <div className="imagesGallerySection">
      <ContentWrapper>
        <div className="sectionHeading">🖼️ Stills &amp; Backdrops</div>

        <div className="galleryTabs">
          {backdrops.length > 0 && (
            <button
              type="button"
              className={`galleryTab ${activeTab === "backdrops" ? "active" : ""}`}
              onClick={() => setActiveTab("backdrops")}
            >
              Stills ({backdrops.length})
            </button>
          )}
          {posters.length > 0 && (
            <button
              type="button"
              className={`galleryTab ${activeTab === "posters" ? "active" : ""}`}
              onClick={() => setActiveTab("posters")}
            >
              Posters ({posters.length})
            </button>
          )}
          {logos.length > 0 && (
            <button
              type="button"
              className={`galleryTab ${activeTab === "logos" ? "active" : ""}`}
              onClick={() => setActiveTab("logos")}
            >
              Logos ({logos.length})
            </button>
          )}
        </div>

        <div className="galleryCarouselWrap">
          {showLeftArrow && (
            <BsFillArrowLeftCircleFill
              className="galleryArrow left"
              onClick={() => scroll("left")}
            />
          )}
          <div
            className={`galleryTrack ${activeTab === "posters" ? "isPosters" : ""}`}
            ref={scrollRef}
          >
            {loading
              ? Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="gallerySkeleton skeleton" />
                ))
              : currentImages.map((img, idx) => (
                  <div
                    key={`${img.file_path}-${idx}`}
                    className={`galleryCard ${activeTab === "logos" ? "isLogo" : ""}`}
                    onClick={() => setLightboxImg(origBaseUrl + img.file_path)}
                  >
                    <img
                      src={baseUrl + img.file_path}
                      alt={`${activeTab} ${idx + 1}`}
                      loading="lazy"
                    />
                  </div>
                ))}
          </div>
          {showRightArrow && (
            <BsFillArrowRightCircleFill
              className="galleryArrow right"
              onClick={() => scroll("right")}
            />
          )}
        </div>
      </ContentWrapper>

      {lightboxImg && (
        <div
          className="galleryLightbox"
          onClick={() => setLightboxImg(null)}
        >
          <button
            type="button"
            className="lightboxClose"
            onClick={() => setLightboxImg(null)}
            aria-label="Close preview"
          >
            <AiOutlineClose />
          </button>
          <img
            src={lightboxImg}
            alt="Full resolution preview"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};

export default ImagesSection;
