import React, { useRef } from "react";
import {
  BsFillArrowLeftCircleFill,
  BsFillArrowRightCircleFill,
} from "react-icons/bs";

import ContentWrapper from "../contentWrapper/ContentWrapper";
import MovieCard from "../movieCard/MovieCard";
import useCarouselScroll from "../../hooks/useCarouselScroll";

import "./style.scss";

const Carousel = ({
  data,
  loading,
  endpoint,
  title,
  showWatchedDate,
  onCardClick,
}) => {
  const carouselContainer = useRef();
  const { showLeftArrow, showRightArrow } = useCarouselScroll(
    carouselContainer,
    [data, loading],
  );

  const navigation = (dir) => {
    const container = carouselContainer.current;

    const scrollAmount =
      dir === "left"
        ? container.scrollLeft - (container.offsetWidth + 20)
        : container.scrollLeft + (container.offsetWidth + 20);

    container.scrollTo({
      left: scrollAmount,
      behavior: "smooth",
    });
  };

  const skItem = () => {
    return (
      <div className="skeletonItem">
        <div className="posterBlock skeleton"></div>
        <div className="textBlock">
          <div className="title skeleton"></div>
          <div className="date skeleton"></div>
        </div>
      </div>
    );
  };

  return (
    <div className="carousel">
      <ContentWrapper>
        {title && <div className="carouselTitle">{title}</div>}
        {!loading && data?.length > 0 && (
          <>
            {showLeftArrow && (
              <BsFillArrowLeftCircleFill
                className="carouselLeftNav arrow"
                onClick={() => navigation("left")}
              />
            )}
            {showRightArrow && (
              <BsFillArrowRightCircleFill
                className="carouselRighttNav arrow"
                onClick={() => navigation("right")}
              />
            )}
          </>
        )}
        {!loading ? (
          data?.length > 0 ? (
            <div className="carouselItems" ref={carouselContainer}>
              {data.map((item) => {
                return (
                  <MovieCard
                    key={`${item.media_type || endpoint}-${item.id}`}
                    data={item}
                    mediaType={item.media_type || endpoint}
                    showWatchedDate={showWatchedDate}
                    onCardClick={onCardClick}
                  />
                );
              })}
            </div>
          ) : (
            <div className="carouselItemsEmpty">
              <div className="noItems">
                <div className="noItemsIcon">🎬</div>
                <div className="noItemsText">
                  No {title?.toLowerCase() || "items"} available
                </div>
                <div className="noItemsSubtext">
                  Check back later for updates
                </div>
              </div>
            </div>
          )
        ) : (
          <div className="loadingSkeleton">
            {skItem()}
            {skItem()}
            {skItem()}
            {skItem()}
            {skItem()}
          </div>
        )}
      </ContentWrapper>
    </div>
  );
};

export default Carousel;
