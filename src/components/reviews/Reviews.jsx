import React, { useState } from "react";
import { useSelector } from "react-redux";
import ContentWrapper from "../contentWrapper/ContentWrapper";
import Img from "../lazyLoadImage/Img";
import avatar from "../../assets/avatar.png";
import "./style.scss";

const Reviews = ({ data }) => {
  const [expanded, setExpanded] = useState(false);
  const { url } = useSelector((state) => state.home);

  const results = Array.isArray(data?.results) ? data.results : [];
  const displayReviews = expanded ? results : results.slice(0, 2);

  return (
    <div className="reviews">
      <ContentWrapper>
        <div className="sectionHeading">
          Reviews ({data?.total_results || results.length || 0})
        </div>
        {displayReviews.length > 0 ? (
          <div className="reviewsList">
            {displayReviews.map((review) => (
              <div key={review.id} className="reviewItem">
                <div className="reviewHeader">
                  <div className="avatar">
                    <Img
                      src={
                        review.author_details?.avatar_path && url?.profile
                          ? url.profile + review.author_details.avatar_path
                          : avatar
                      }
                    />
                  </div>
                  <div className="info">
                    <div className="name">{review.author}</div>
                    {review.author_details?.rating && (
                      <div className="rating">
                        Rating: {review.author_details.rating}/10
                      </div>
                    )}
                  </div>
                </div>
                <div className="content">{review.content}</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="noReviews" style={{ color: "rgba(255,255,255,0.6)", padding: "16px 0" }}>
            No reviews available yet.
          </div>
        )}
        {results.length > 2 && (
          <div className="showMore">
            <button onClick={() => setExpanded(!expanded)}>
              {expanded ? "Show Less" : "Show More"}
            </button>
          </div>
        )}
      </ContentWrapper>
    </div>
  );
};

export default Reviews;
