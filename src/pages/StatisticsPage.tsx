import Plot from "react-plotly.js";
import { linearRegression, linearRegressionLine } from "simple-statistics";
import { Indicators, Participants, type IndicatorKey } from "@/data";
import { useMemo, useState } from "react";

function joinedIndicatorKeys(xKey: IndicatorKey, yKey: IndicatorKey) {
    const xCountries = Indicators[xKey].countries;
    const yCountries = Indicators[yKey].countries;

    return Object.keys(Participants)
        .map(iso3 => {
            const country = Participants[iso3];
            const x = xCountries[iso3];
            const y = yCountries[iso3];
            if (!country || !x || !y || x.value === null || y.value === null) return null;
            return { iso3, country, x, y };
        })
        .filter(d => d !== null);
}

const indicatorKeys = Object.keys(Indicators) as IndicatorKey[];


export default function StatisticsPage() {
    const [xKey, setXKey] = useState<IndicatorKey>("AIUSESCH");
    const [yKey, setYKey] = useState<IndicatorKey>("SCIENCE_SCORES");

    const joinedData = useMemo(() => joinedIndicatorKeys(xKey, yKey), [xKey, yKey]);
    const reg = useMemo(
        () => linearRegression(joinedData.map(d => [d.x.value!, d.y.value!])),
        [joinedData]
    );
    const line = useMemo(() => linearRegressionLine(reg), [reg]);
    const minX = useMemo(() => Math.min(...joinedData.map(d => d.x.value!)), [joinedData]);
    const maxX = useMemo(() => Math.max(...joinedData.map(d => d.x.value!)), [joinedData]);
    return (
        <>
            <div className="page-header">
                <h2>Explore how the 2025 PISA study targets AI usage in education</h2>
                <p className="page-intro">
                    Choose between indicators to explore relationships between educational AI use and
                    student performance.
                </p>
            </div>
            <div className="stats-layout">
                <div className="axis-controls">
                    <label className="axis-label">
                        X axis:
                        <select value={xKey} onChange={e => setXKey(e.target.value as IndicatorKey)}>
                            {indicatorKeys.map(key => (
                                <option key={key} value={key} disabled={key === yKey}>
                                    {Indicators[key].label}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="axis-label">
                        Y axis:
                        <select value={yKey} onChange={e => setYKey(e.target.value as IndicatorKey)}>
                            {indicatorKeys.map(key => (
                                <option key={key} value={key} disabled={key === xKey}>
                                    {Indicators[key].label}
                                </option>
                            ))}
                        </select>
                    </label>
                </div>
                <div className="plot-container">
                    <Plot
                        config={{ displayModeBar: false }}
                        data={[{
                            type: "scatter",
                            mode: "markers",
                            showlegend: false,
                            x: joinedData.map(d => d.x.value),
                            y: joinedData.map(d => d.y.value),
                            error_y: {
                                type: "data",
                                array: joinedData.map(d => d.y.se),
                                visible: true,
                                thickness: 1,
                                color: "#b5b5b0",
                            },
                            text: joinedData.map(d => d.country.name),
                            hovertemplate: "<b>%{text}</b><br>" + Indicators[xKey].label + ": %{x:.2f}<br>" +
                                Indicators[yKey].label + ": %{y:.2f}<extra></extra>",
                            marker: { size: 6, color: "#d3a8e4", opacity: 0.8 },
                        },
                        {
                            type: "scatter",
                            mode: "lines+text",
                            showlegend: false,
                            x: [minX, maxX],
                            y: [line(minX), line(maxX)],
                            line: { color: "black", dash: "dash" },
                        }]}
                        useResizeHandler
                        style={{ width: "100%", height: "100%" }}
                        layout={{
                            autosize: true,
                            margin: { t: 20, r: 20, b: 80, l: 80 },
                            xaxis: { title: { text: Indicators[xKey].label } },
                            yaxis: { title: { text: Indicators[yKey].label } },
                            annotations: [{
                                x: maxX,
                                y: line(maxX),
                                xref: "x",
                                yref: "y",
                                text: `y = ${reg.m.toFixed(2)}x + ${reg.b.toFixed(2)}`,
                                showarrow: false,
                                yshift: -12,
                                xshift: 15,
                            }],
                            font: { family: "system-ui, sans-serif", color: "#0b0b0b" },
                        }}
                    />
                </div>
            </div>
        </>
    );
}