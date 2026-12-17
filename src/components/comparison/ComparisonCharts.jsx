import React from "react";
import {
    ResponsiveContainer,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    LineChart,
    Line,
} from "recharts";
import "./comparison.scss";

const COLOR_1 = "#da2f68";
const COLOR_2 = "#2196f3";

const CustomTooltip = ({ active, payload, label, suffix = "" }) => {
    if (!active || !payload?.length) return null;
    return (
        <div className="cmpChartTooltip">
            <div className="tooltipLabel">{label}</div>
            {payload.map((entry) => (
                <div key={entry.dataKey} className="tooltipRow">
                    <span
                        className="tooltipDot"
                        style={{ backgroundColor: entry.color }}
                    />
                    <span className="tooltipName">{entry.name}:</span>
                    <span className="tooltipVal">
                        {entry.value !== null && entry.value !== undefined
                            ? `${entry.value}${suffix}`
                            : "N/A"}
                    </span>
                </div>
            ))}
        </div>
    );
};

const ComparisonCharts = ({
    title1,
    title2,
    seasonChartData = null,
    seasonMatrixData = null,
}) => {
    if (!Array.isArray(seasonChartData) || seasonChartData.length === 0) return null;

    return (
        <div className="cmpChartsSection">
            <div className="chartCard chartCard--full">
                <div className="chartCardHeader">
                    <h4>Season-by-Season Rating Trajectory</h4>
                    <span className="chartSub">
                        Average episode rating per season (TMDB episode scores)
                    </span>
                </div>
                <div className="chartBox">
                    <ResponsiveContainer width="100%" height={290}>
                        <LineChart
                            data={seasonChartData}
                            margin={{ top: 12, right: 20, left: -12, bottom: 4 }}
                        >
                            <CartesianGrid
                                strokeDasharray="3 3"
                                stroke="rgba(255,255,255,0.08)"
                            />
                            <XAxis
                                dataKey="season"
                                tick={{ fill: "rgba(255,255,255,0.8)", fontSize: 12 }}
                            />
                            <YAxis
                                domain={[5, 10]}
                                tick={{ fill: "rgba(255,255,255,0.65)", fontSize: 11 }}
                            />
                            <Tooltip content={<CustomTooltip suffix="/10" />} />
                            <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                            <Line
                                type="monotone"
                                dataKey={title1}
                                stroke={COLOR_1}
                                strokeWidth={3}
                                dot={{ r: 4, fill: COLOR_1 }}
                                activeDot={{ r: 6 }}
                                connectNulls={false}
                            />
                            <Line
                                type="monotone"
                                dataKey={title2}
                                stroke={COLOR_2}
                                strokeWidth={3}
                                dot={{ r: 4, fill: COLOR_2 }}
                                activeDot={{ r: 6 }}
                                connectNulls={false}
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </div>

                {seasonMatrixData && seasonMatrixData.length > 0 && (
                    <div className="seasonMatrixWrap">
                        <h5>All Seasons Head-to-Head</h5>
                        <div className="seasonMatrixGrid">
                            {seasonMatrixData.map((row) => {
                                const s1 = row.avg1;
                                const s2 = row.avg2;
                                const win1 = s1 !== null && (s2 === null || s1 > s2);
                                const win2 = s2 !== null && (s1 === null || s2 > s1);
                                return (
                                    <div key={row.seasonNumber} className="seasonRowCard">
                                        <span className="seasonTag">Season {row.seasonNumber}</span>
                                        <div className="seasonMatchup">
                                            <div className="sSide">
                                                <span className={`sScore ${win1 ? "win1" : ""}`}>
                                                    {typeof s1 === "number" ? `★ ${s1.toFixed(1)}` : "—"}
                                                </span>
                                                <span className="sMeta">
                                                    {row.eps1 ? `${row.eps1} eps` : "N/A"}
                                                </span>
                                            </div>
                                            <span className="sVs">VS</span>
                                            <div className="sSide">
                                                <span className={`sScore ${win2 ? "win2" : ""}`}>
                                                    {typeof s2 === "number" ? `★ ${s2.toFixed(1)}` : "—"}
                                                </span>
                                                <span className="sMeta">
                                                    {row.eps2 ? `${row.eps2} eps` : "N/A"}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ComparisonCharts;
