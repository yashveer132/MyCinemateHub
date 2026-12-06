import React from "react";
import "./style.scss";
import ContentWrapper from "../../../components/contentWrapper/ContentWrapper";
import {
  FaPlay,
  FaShoppingCart,
  FaDollarSign,
  FaInfoCircle,
  FaFilm,
} from "react-icons/fa";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import Img from "../../../components/lazyLoadImage/Img";

const GENRE_COLORS = ["#8884d8", "#82ca9d", "#ffc658", "#ff7c7c", "#8dd1e1"];

const WatchProviders = ({ data, genres }) => {
  const hasProviders =
    data?.flatrate?.length > 0 ||
    data?.rent?.length > 0 ||
    data?.buy?.length > 0;

  const genresData = (genres || []).map((genre) => ({
    name: genre.name,
    value: 1,
  }));

  const hasGenres = genresData.length > 0;

  if (!hasProviders && !hasGenres) {
    return (
      <div className="watchProviders">
        <ContentWrapper>
          <div className="noProviders">
            <FaInfoCircle />
            <span>
              Watch providers are not available for this title in your region
            </span>
          </div>
        </ContentWrapper>
      </div>
    );
  }

  return (
    <div className="watchProviders">
      <ContentWrapper>
        <div className="watchOptions">
          {!hasProviders && (
            <div className="option noProvidersCard">
              <div className="optionHeader">
                <FaInfoCircle />
                <span>Watch Providers</span>
              </div>
              <p className="noProvidersInline">
                Not available for streaming, rent, or buy in your region
              </p>
            </div>
          )}

          {data?.flatrate && data.flatrate.length > 0 && (
            <div className="option">
              <div className="optionHeader">
                <FaPlay />
                <span>Stream</span>
              </div>
              <div className="providers">
                {data.flatrate.map((provider) => (
                  <div key={provider.provider_id} className="provider">
                    <Img
                      src={`https://image.tmdb.org/t/p/original${provider.logo_path}`}
                    />
                    <span>{provider.provider_name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data?.rent && data.rent.length > 0 && (
            <div className="option">
              <div className="optionHeader">
                <FaDollarSign />
                <span>Rent</span>
              </div>
              <div className="providers">
                {data.rent.map((provider) => (
                  <div key={provider.provider_id} className="provider">
                    <Img
                      src={`https://image.tmdb.org/t/p/original${provider.logo_path}`}
                    />
                    <span>{provider.provider_name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data?.buy && data.buy.length > 0 && (
            <div className="option">
              <div className="optionHeader">
                <FaShoppingCart />
                <span>Buy</span>
              </div>
              <div className="providers">
                {data.buy.map((provider) => (
                  <div key={provider.provider_id} className="provider">
                    <Img
                      src={`https://image.tmdb.org/t/p/original${provider.logo_path}`}
                    />
                    <span>{provider.provider_name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {hasGenres && (
            <div className="option genreOption">
              <div className="optionHeader">
                <FaFilm />
                <span>Genres Distribution</span>
              </div>
              <div className="genreChartContainer">
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie
                      data={genresData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) =>
                        `${name} ${(percent * 100).toFixed(0)}%`
                      }
                      outerRadius={58}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {genresData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={GENRE_COLORS[index % GENRE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      </ContentWrapper>
    </div>
  );
};

export default WatchProviders;
