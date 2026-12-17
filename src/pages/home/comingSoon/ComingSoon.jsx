import React, { useState, useEffect } from "react";
import dayjs from "dayjs";
import ContentWrapper from "../../../components/contentWrapper/ContentWrapper";
import SwitchTabs from "../../../components/switchTabs/SwitchTabs";
import Carousel from "../../../components/carousel/Carousel";
import { fetchDataFromApi } from "../../../utils/api";
import "./style.scss";

const ComingSoon = () => {
  const [endpoint, setEndpoint] = useState("movie");
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchComingSoon = async () => {
      setLoading(true);

      const today = dayjs().format("YYYY-MM-DD");
      const sixMonthsFromNow = dayjs().add(6, "month").format("YYYY-MM-DD");

      try {
        const isMovie = endpoint === "movie";
        const apiPath = isMovie ? "/discover/movie" : "/discover/tv";
        const dateFilter = isMovie
          ? {
              "primary_release_date.gte": today,
              "primary_release_date.lte": sixMonthsFromNow,
            }
          : {
              "first_air_date.gte": today,
              "first_air_date.lte": sixMonthsFromNow,
            };

        const [page1, page2, page3] = await Promise.all(
          [1, 2, 3].map((page) =>
            fetchDataFromApi(apiPath, {
              sort_by: "popularity.desc",
              ...dateFilter,
              page,
            }),
          ),
        );

        const allResults = [
          ...(page1?.results || []),
          ...(page2?.results || []),
          ...(page3?.results || []),
        ];

        const uniqueResults = Array.from(
          new Map(allResults.map((item) => [item.id, item])).values(),
        );

        const filteredResults = uniqueResults.filter((item) => {
          const releaseDate =
            endpoint === "movie"
              ? item.release_date || item.primary_release_date
              : item.first_air_date;

          if (!releaseDate) return false;

          return dayjs(releaseDate).isAfter(dayjs().subtract(1, "day"));
        });

        filteredResults.sort((a, b) => {
          const dateA =
            endpoint === "movie"
              ? a.release_date || a.primary_release_date
              : a.first_air_date;
          const dateB =
            endpoint === "movie"
              ? b.release_date || b.primary_release_date
              : b.first_air_date;

          const dateComparison = dayjs(dateA).diff(dayjs(dateB));
          if (dateComparison !== 0) return dateComparison;

          return b.popularity - a.popularity;
        });

        setData(filteredResults);
      } catch (error) {
        console.error("Error fetching coming soon data:", error);
        setData([]);
      }

      setLoading(false);
    };

    fetchComingSoon();
  }, [endpoint]);

  const onTabChange = (tab) => {
    setEndpoint(tab === "Movies" ? "movie" : "tv");
  };

  return (
    <div className="carouselSection comingSoonSection">
      <ContentWrapper>
        <span className="carouselTitle">Coming Soon</span>
        <SwitchTabs data={["Movies", "TV Shows"]} onTabChange={onTabChange} />
      </ContentWrapper>
      <Carousel data={data} loading={loading} endpoint={endpoint} />
    </div>
  );
};

export default ComingSoon;
