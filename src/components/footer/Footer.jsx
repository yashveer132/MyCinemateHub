import React from "react";
import { Link } from "react-router-dom";
import ContentWrapper from "../contentWrapper/ContentWrapper";
import "./style.scss";

const Footer = () => {
  return (
    <footer className="footer">
      <ContentWrapper>
        <div className="footerGrid">
          <div className="footerBrand">
            <Link to="/" className="brandLogo">
              Cinemate
            </Link>
            <p className="brandDescription">
              Your intelligent cinema companion. Explore films and series, craft
              smart playlists, compare titles head-to-head, read community
              discussions, and uncover personalized taste insights.
            </p>
          </div>

          <div className="footerColumn">
            <h4 className="columnTitle">Discover</h4>
            <ul className="linkList">
              <li>
                <Link to="/explore/movie">Explore Movies</Link>
              </li>
              <li>
                <Link to="/explore/tv">Explore TV Shows</Link>
              </li>
              <li>
                <Link to="/top-movies">Top Movies</Link>
              </li>
              <li>
                <Link to="/top-shows">Top Shows</Link>
              </li>
            </ul>
          </div>

          <div className="footerColumn">
            <h4 className="columnTitle">Smart Tools</h4>
            <ul className="linkList">
              <li>
                <Link to="/ai-playlists">Smart Playlists</Link>
              </li>
              <li>
                <Link to="/compare">Compare Movies</Link>
              </li>
              <li>
                <Link to="/series-comparison">Compare Series</Link>
              </li>
              <li>
                <Link to="/searchPeople">Search People</Link>
              </li>
            </ul>
          </div>

          <div className="footerColumn">
            <h4 className="columnTitle">Your Space</h4>
            <ul className="linkList">
              <li>
                <Link to="/profile">My Profile</Link>
              </li>
              <li>
                <Link to="/watch-providers">Where to Watch</Link>
              </li>
            </ul>
          </div>
        </div>
      </ContentWrapper>
    </footer>
  );
};

export default Footer;
