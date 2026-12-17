import React from "react";
import logo from "../../assets/title.jpg";
import "./style.scss";

const Spinner = ({ initial, compact = false, label = "Loading..." }) => {
  if (compact) {
    return (
      <div className="loadingSpinner compact">
        <svg className="spinner" viewBox="0 0 50 50">
          <circle
            className="path"
            cx="25"
            cy="25"
            r="20"
            fill="none"
            strokeWidth="5"
          ></circle>
        </svg>
      </div>
    );
  }

  return (
    <div className={`loadingSpinner ${initial ? "initial" : ""}`}>
      <div className="loadingCard">
        <div className="loadingBrand">
          <div className="brandLogoWrap">
            <img src={logo} alt="Cinemate" />
          </div>
          <span className="brandName">Cinemate</span>
        </div>

        <div className="spinnerRingWrap">
          <svg className="spinner" viewBox="0 0 50 50">
            <defs>
              <linearGradient id="cinemateSpinnerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f89e00" />
                <stop offset="100%" stopColor="#da2f68" />
              </linearGradient>
            </defs>
            <circle
              className="path"
              cx="25"
              cy="25"
              r="20"
              fill="none"
              strokeWidth="4.5"
            ></circle>
          </svg>
        </div>

        <p className="loadingLabel">{label}</p>
        <div className="loadingBar">
          <div className="loadingBarFill" />
        </div>
      </div>
    </div>
  );
};

export default Spinner;
