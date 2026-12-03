import Plot from "react-plotly.js";
import { linearRegression, linearRegressionLine } from "simple-statistics";
import { Indicators, Participants, type IndicatorKey } from "@/data";
import { useMemo, useState } from "react";
import pcorrtest from "@stdlib/stats-pcorrtest";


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

    const stats = useMemo(() => {
        const xs = joinedData.map(d => d.x.value!);
        const ys = joinedData.map(d => d.y.value!);
        const result = pcorrtest(xs, ys);
        const r = result.statistic;
        return { n: xs.length, r, r2: r * r, p: result.pValue };
    }, [joinedData]);

    const formatP = (p: number) => (p < 0.001 ? "< 0.001" : p.toFixed(3));

    const [show, setShow] = useState({
        line: true, equation: true, r: false, r2: true, p: true, n: false,
    });
    const toggle = (k: keyof typeof show) => setShow(s => ({ ...s, [k]: !s[k] }));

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
                <div className="plot-row">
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
                            ...(show.line ? [{
                                type: "scatter" as const,
                                mode: "lines" as const,
                                showlegend: false,
                                hoverinfo: "skip" as const,
                                x: [minX, maxX],
                                y: [line(minX), line(maxX)],
                                line: { color: "black", dash: "dash" as const },
                            }] : []),
                            ]}
                            useResizeHandler
                            style={{ width: "100%", height: "100%" }}
                            layout={{
                                autosize: true,
                                margin: { t: 20, r: 20, b: 80, l: 80 },
                                xaxis: { title: { text: Indicators[xKey].label } },
                                yaxis: { title: { text: Indicators[yKey].label } },
                                font: { family: "system-ui, sans-serif", color: "#0b0b0b" },
                            }}
                        />
                    </div>
                    <aside className="stats-box">
                        <h3>Statistics</h3>
                        <fieldset>
                            <legend>Line of Best Fit</legend>
                            <label><input type="checkbox" checked={show.line} onChange={() => toggle("line")} /> Show Line</label>
                            <label><input type="checkbox" checked={show.equation} onChange={() => toggle("equation")} /> Equation</label>
                        </fieldset>
                        <fieldset>
                            <legend>Show</legend>
                            <label><input type="checkbox" checked={show.r2} onChange={() => toggle("r2")} /> R²</label>
                            <label><input type="checkbox" checked={show.p} onChange={() => toggle("p")} /> p-value</label>
                            <label><input type="checkbox" checked={show.r} onChange={() => toggle("r")} /> Correlation (r)</label>
                            <label><input type="checkbox" checked={show.n} onChange={() => toggle("n")} /> Countries (n)</label>
                        </fieldset>

                        <dl className="stats-values">
                            {show.equation && <><dt>Equation</dt><dd>y = {reg.m.toFixed(2)}x {reg.b >= 0 ? "+" : "−"} {Math.abs(reg.b).toFixed(2)}</dd></>}
                            {show.r2 && <><dt>R²</dt><dd>{stats.r2.toFixed(3)}</dd></>}
                            {show.p && <><dt>p-value</dt><dd>{formatP(stats.p)}</dd></>}
                            {show.r && <><dt>r</dt><dd>{stats.r.toFixed(3)}</dd></>}
                            {show.n && <><dt>n</dt><dd>{stats.n}</dd></>}
                        </dl>
                    </aside>
                </div>
            </div >
        </>
    );
}