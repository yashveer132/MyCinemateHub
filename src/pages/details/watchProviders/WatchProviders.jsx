import React, { useState, useMemo, useEffect } from "react";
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

const regionDisplayNames =
  typeof Intl !== "undefined" && Intl.DisplayNames
    ? new Intl.DisplayNames(["en"], { type: "region" })
    : null;

const getRegionLabel = (code) => {
  if (!code) return "";
  try {
    return regionDisplayNames?.of(code) || REGION_NAMES[code] || code;
  } catch {
    return REGION_NAMES[code] || code;
  }
};

const REGION_NAMES = {
  IN: "🇮🇳 India",
  US: "🇺🇸 United States",
  GB: "🇬🇧 United Kingdom",
  CA: "🇨🇦 Canada",
  AU: "🇦🇺 Australia",
  DE: "🇩🇪 Germany",
  FR: "🇫🇷 France",
  JP: "🇯🇵 Japan",
  KR: "🇰🇷 South Korea",
  BR: "🇧🇷 Brazil",
  ES: "🇪🇸 Spain",
  IT: "🇮🇹 Italy",
};

const hasAnyProvider = (entry) =>
  Boolean(
    entry?.flatrate?.length ||
      entry?.rent?.length ||
      entry?.buy?.length ||
      entry?.free?.length ||
      entry?.ads?.length,
  );

const WatchProviders = ({ allResults, genres }) => {
  const availableRegions = useMemo(() => {
    if (!allResults) return [];
    const keys = Object.keys(allResults).filter((k) =>
      hasAnyProvider(allResults[k]),
    );
    const priority = ["IN", "US", "GB", "CA", "AU", "DE", "FR", "JP"];
    return [
      ...priority.filter((k) => keys.includes(k)),
      ...keys.filter((k) => !priority.includes(k)).sort(),
    ];
  }, [allResults]);

  const [region, setRegion] = useState("IN");

  useEffect(() => {
    if (availableRegions.length > 0 && !availableRegions.includes(region)) {
      setRegion(
        availableRegions.includes("IN")
          ? "IN"
          : availableRegions.includes("US")
            ? "US"
            : availableRegions[0],
      );
    }
  }, [availableRegions, region]);

  const data = allResults?.[region] || null;
  const freeOrAds = [
    ...(data?.free || []),
    ...(data?.ads || []),
  ].filter(
    (p, idx, arr) =>
      arr.findIndex((x) => x.provider_id === p.provider_id) === idx,
  );
  const hasProviders =
    data?.flatrate?.length > 0 ||
    data?.rent?.length > 0 ||
    data?.buy?.length > 0 ||
    freeOrAds.length > 0;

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
        {availableRegions.length > 0 && (
          <div className="regionSelectorBar">
            <span className="regionLabel">🌐 Streaming Region:</span>
            <select
              aria-label="Select streaming region"
              className="regionSelect"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
            >
              {availableRegions.map((code) => (
                <option key={code} value={code}>
                  {getRegionLabel(code)}
                </option>
              ))}
            </select>
          </div>
        )}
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
                    {provider.logo_path && (
                      <Img
                        src={`https://image.tmdb.org/t/p/original${provider.logo_path}`}
                      />
                    )}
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
                    {provider.logo_path && (
                      <Img
                        src={`https://image.tmdb.org/t/p/original${provider.logo_path}`}
                      />
                    )}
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
                    {provider.logo_path && (
                      <Img
                        src={`https://image.tmdb.org/t/p/original${provider.logo_path}`}
                      />
                    )}
                    <span>{provider.provider_name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {freeOrAds.length > 0 && (
            <div className="option">
              <div className="optionHeader">
                <FaPlay />
                <span>Free / Ads</span>
              </div>
              <div className="providers">
                {freeOrAds.map((provider) => (
                  <div key={provider.provider_id} className="provider">
                    {provider.logo_path && (
                      <Img
                        src={`https://image.tmdb.org/t/p/original${provider.logo_path}`}
                      />
                    )}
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
                <ResponsiveContainer width="100%" height={130}>
                  <PieChart>
                    <Pie
                      data={genresData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      outerRadius={54}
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
              <div className="genreLegend">
                {genresData.map((entry, index) => {
                  const pct = Math.round((1 / genresData.length) * 100);
                  return (
                    <span key={entry.name} className="genreLegendItem">
                      <span
                        className="legendDot"
                        style={{
                          backgroundColor:
                            GENRE_COLORS[index % GENRE_COLORS.length],
                        }}
                      />
                      {entry.name} ({pct}%)
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </ContentWrapper>
    </div>
  );
};

export default WatchProviders;
