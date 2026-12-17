import React, { useState, useEffect } from "react";
import dayjs from "dayjs";
import { Link } from "react-router-dom";
import ContentWrapper from "../../../components/contentWrapper/ContentWrapper";
import SwitchTabs from "../../../components/switchTabs/SwitchTabs";
import Carousel from "../../../components/carousel/Carousel";
import { fetchDataFromApi } from "../../../utils/api";

const providers = [
  { id: 8, name: "Netflix" },
  { id: 9, name: "Prime Video" },
  { id: 337, name: "Disney+" },
  { id: 350, name: "Apple TV+" },
];

const WatchProviders = () => {
  const [provider, setProvider] = useState(providers[0].id);
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const fetchData = async () => {
      setLoading(true);
      const today = dayjs().format("YYYY-MM-DD");

      try {
        const [movieData, tvData] = await Promise.all([
          fetchDataFromApi("/discover/movie", {
            with_watch_providers: provider,
            watch_region: "US",
            with_watch_monetization_types: "flatrate",
            sort_by: "popularity.desc",
            "primary_release_date.lte": today,
            "vote_count.gte": 50,
            "vote_average.gte": 6,
            page: 1,
          }),
          fetchDataFromApi("/discover/tv", {
            with_watch_providers: provider,
            watch_region: "US",
            with_watch_monetization_types: "flatrate",
            sort_by: "popularity.desc",
            "first_air_date.lte": today,
            "vote_count.gte": 30,
            "vote_average.gte": 6,
            page: 1,
          }),
        ]);

        const movieResults = (movieData?.results || []).map((item) => ({
          ...item,
          media_type: "movie",
        }));
        const tvResults = (tvData?.results || []).map((item) => ({
          ...item,
          media_type: "tv",
        }));

        let allResults = [...movieResults, ...tvResults].sort(
          (a, b) => (b.popularity || 0) - (a.popularity || 0),
        );

        if (allResults.length < 20) {
          const [fbMovieData, fbTvData] = await Promise.all([
            fetchDataFromApi("/discover/movie", {
              with_watch_providers: provider,
              watch_region: "US",
              with_watch_monetization_types: "flatrate",
              sort_by: "popularity.desc",
              "primary_release_date.lte": today,
              page: 1,
            }),
            fetchDataFromApi("/discover/tv", {
              with_watch_providers: provider,
              watch_region: "US",
              with_watch_monetization_types: "flatrate",
              sort_by: "popularity.desc",
              "first_air_date.lte": today,
              page: 1,
            }),
          ]);
          const fbMovies = (fbMovieData?.results || []).map((item) => ({
            ...item,
            media_type: "movie",
          }));
          const fbTv = (fbTvData?.results || []).map((item) => ({
            ...item,
            media_type: "tv",
          }));
          allResults = [...allResults, ...fbMovies, ...fbTv];
        }

        const uniqueResults = [];
        const seenIds = new Set();
        for (const item of allResults) {
          const uniqueKey = `${item.media_type}-${item.id}`;
          if (!seenIds.has(uniqueKey)) {
            uniqueResults.push(item);
            seenIds.add(uniqueKey);
          }
        }
        if (!cancelled) {
          setData(uniqueResults.slice(0, 20));
        }
      } catch (error) {
        console.error("Error fetching watch providers:", error);
        if (!cancelled) setData([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchData();
    return () => {
      cancelled = true;
    };
  }, [provider]);

  const onTabChange = (tab) => {
    const selected = providers.find((p) => p.name === tab);
    if (selected?.id) setProvider(selected.id);
  };

  const tabData = providers.map((p) => p.name);

  return (
    <div className="carouselSection watchProvidersSection">
      <ContentWrapper>
        <div className="titleWithButton">
          <span className="carouselTitle">What's Streaming</span>
          <Link to="/watch-providers" className="browseAllBtn">
            Browse All Providers
          </Link>
        </div>
        <SwitchTabs data={tabData} onTabChange={onTabChange} />
      </ContentWrapper>
      <Carousel data={data} loading={loading} endpoint="movie" />
    </div>
  );
};

export default WatchProviders;
