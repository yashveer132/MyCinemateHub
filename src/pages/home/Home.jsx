import React from "react";
import "./style.scss";
import HeroBanner from "./heroBanner/HeroBanner";
import Trending from "./trending/Trending";
import PersonalShelf from "./personalShelf/PersonalShelf";
import WatchProviders from "./watchProviders/WatchProviders";
import LatestVideos from "./latestVideos/LatestVideos";
import Popular from "./popular/Popular";
import ComingSoon from "./comingSoon/ComingSoon";
import TopRated from "./topRated/topRated";
import MovieCollections from "./movieCollections/MovieCollections";
import MovieLength from "./movieLength/MovieLength";
import MovieByYear from "./movieByYear/MovieByYear";

const Home = () => {
  return (
    <div className="homePage">
      <HeroBanner />
      <Trending />
      <PersonalShelf />
      <WatchProviders />
      <LatestVideos />
      <Popular />
      <ComingSoon />
      <TopRated />
      <MovieCollections />
      <MovieLength />
      <MovieByYear />
    </div>
  );
};

export default Home;
