import React, { useRef } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  BsFillArrowLeftCircleFill,
  BsFillArrowRightCircleFill,
} from "react-icons/bs";

import "./style.scss";

import ContentWrapper from "../../../components/contentWrapper/ContentWrapper";
import Img from "../../../components/lazyLoadImage/Img";
import avatar from "../../../assets/avatar.png";
import useCarouselScroll from "../../../hooks/useCarouselScroll";

const Cast = ({ data, loading }) => {
  const { url } = useSelector((state) => state.home);
  const navigate = useNavigate();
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

  const skeleton = () => {
    return (
      <div className="skItem">
        <div className="circle skeleton"></div>
        <div className="row skeleton"></div>
        <div className="row2 skeleton"></div>
      </div>
    );
  };

  const handlePersonClick = (personId) => {
    navigate(`/person/${personId}`);
  };

  return (
    <div className="castSection">
      <ContentWrapper>
        <div className="sectionHeading">Cast</div>
        {!loading ? (
          data?.length > 0 ? (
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
              <div className="listItems" ref={carouselContainer}>
                {data.map((item) => {
                  let imgUrl = item.profile_path && url?.profile
                    ? url.profile + item.profile_path
                    : avatar;
                  return (
                    <div
                      key={item.id}
                      className="listItem"
                      onClick={() => handlePersonClick(item.id)}
                    >
                      <div className="profileImg">
                        <Img src={imgUrl} />
                      </div>
                      <div className="name">{item.name}</div>
                      <div className="character">{item.character}</div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="listItemsEmpty">
              <div className="noCast">
                <div className="noCastIcon">🎭</div>
                <div className="noCastText">No cast information available</div>
                <div className="noCastSubtext">
                  Cast details will be updated when available
                </div>
              </div>
            </div>
          )
        ) : (
          <div className="castSkeleton">
            {skeleton()}
            {skeleton()}
            {skeleton()}
            {skeleton()}
            {skeleton()}
            {skeleton()}
          </div>
        )}
      </ContentWrapper>
    </div>
  );
};

export default Cast;
