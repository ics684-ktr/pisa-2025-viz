import { useMemo, useState } from "react";
import Plot from "react-plotly.js";
import type { Config, Data, Layout, PlotDatum, PlotMouseEvent } from "plotly.js";
import { linearRegression, linearRegressionLine } from "simple-statistics";
import pcorrtest from "@stdlib/stats-pcorrtest";
import { Indicators, ISO3_CODES, Participants, isIso3, type IndicatorKey, type Iso3 } from "@/data";
import { COLORS } from "@/lib/colors";
import ScatterStats, { type Shown } from "./ScatterStats";

/* Outside the component, so react-plotly sees the same object every render and only redraws
when the data or layout changes. */
const config: Partial<Config> = { displayModeBar: false };

const DEFAULT_SHOWN: Shown = {
  line: true, equation: true, r: false, r2: true, p: true, n: false,
};

function isIndicatorKey(key: string): key is IndicatorKey {
  return Object.hasOwn(Indicators, key);
}

const indicatorKeys = Object.keys(Indicators).filter(isIndicatorKey);

function joinIndicators(xKey: IndicatorKey, yKey: IndicatorKey) {
  const xCountries = Indicators[xKey].countries;
  const yCountries = Indicators[yKey].countries;

  return ISO3_CODES.flatMap((iso3) => {
    const x = xCountries[iso3];
    const y = yCountries[iso3];
    if (!x || !y || x.value === null || y.value === null) return [];
    return [{ iso3, name: Participants[iso3].name, x: x.value, y: y.value, ySe: y.se }];
  });
}

type Props = {
  selectedCountry: Iso3 | null;
  onSelectCountry: (iso3: Iso3) => void;
};

export default function IndicatorScatter({ selectedCountry, onSelectCountry }: Props) {
  const [xKey, setXKey] = useState<IndicatorKey>("AIUSESCH");
  const [yKey, setYKey] = useState<IndicatorKey>("SCIENCE_SCORES");
  const [show, setShow] = useState(DEFAULT_SHOWN);
  const toggle = (key: keyof Shown) => setShow((s) => ({ ...s, [key]: !s[key] }));

  const points = useMemo(() => joinIndicators(xKey, yKey), [xKey, yKey]);

  const fit = useMemo(() => linearRegression(points.map((d) => [d.x, d.y])), [points]);

  const stats = useMemo(() => {
    const xs = points.map((d) => d.x);
    const ys = points.map((d) => d.y);
    const result = pcorrtest(xs, ys);
    const r = result.statistic;
    return { n: xs.length, r, r2: r * r, p: result.pValue };
  }, [points]);

  const data = useMemo(() => {
    const traces: Data[] = [
      {
        type: "scatter",
        mode: "markers",
        showlegend: false,
        x: points.map((d) => d.x),
        y: points.map((d) => d.y),
        customdata: points.map((d) => d.iso3),
        error_y: {
          type: "data",
          array: points.map((d) => d.ySe),
          visible: true,
          thickness: 1,
          color: "#b5b5b0",
        },
        text: points.map((d) => d.name),
        hovertemplate: "<b>%{text}</b><br>" + Indicators[xKey].label + ": %{x:.2f}<br>" +
          Indicators[yKey].label + ": %{y:.2f}<extra></extra>",
        marker: { size: 6, color: "#d3a8e4", opacity: 0.8 },
      },
    ];

    if (show.line) {
      const line = linearRegressionLine(fit);
      const minX = Math.min(...points.map((d) => d.x));
      const maxX = Math.max(...points.map((d) => d.x));
      traces.push({
        type: "scatter",
        mode: "lines",
        showlegend: false,
        hoverinfo: "skip",
        x: [minX, maxX],
        y: [line(minX), line(maxX)],
        line: { color: "black", dash: "dash" },
      });
    }

    const selected = points.find((d) => d.iso3 === selectedCountry);
    if (selected) {
      traces.push({
        type: "scatter",
        mode: "markers",
        x: [selected.x],
        y: [selected.y],
        marker: {
          size: 8,
          symbol: "circle-open",
          color: COLORS.selection,
          line: { width: 2.5 },
        },
        showlegend: false,
        hoverinfo: "skip",
      });
    }

    return traces;
  }, [points, fit, show.line, selectedCountry, xKey, yKey]);

  const layout = useMemo(
    (): Partial<Layout> => ({
      autosize: true,
      margin: { t: 20, r: 20, b: 55, l: 55 },
      xaxis: { title: { text: Indicators[xKey].label } },
      yaxis: { title: { text: Indicators[yKey].label } },
      font: { family: "system-ui, sans-serif", color: "#0b0b0b" },
    }),
    [xKey, yKey],
  );

  return (
    <section aria-label="OECD and country comparison">
      <div className="stats-layout">
        <h2>All countries</h2>
        <div className="axis-controls">
          <label className="axis-label">
            X axis:
            <select value={xKey} onChange={(e) => { if (isIndicatorKey(e.target.value)) setXKey(e.target.value); }}>
              {indicatorKeys.map((key) => (
                <option key={key} value={key} disabled={key === yKey}>
                  {Indicators[key].label}
                </option>
              ))}
            </select>
          </label>
          <label className="axis-label">
            Y axis:
            <select value={yKey} onChange={(e) => { if (isIndicatorKey(e.target.value)) setYKey(e.target.value); }}>
              {indicatorKeys.map((key) => (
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
              config={config}
              data={data}
              useResizeHandler
              style={{ width: "100%", height: "100%" }}
              layout={layout}
              onClick={(event: PlotMouseEvent) => {
                if (!event?.points.length) return;
                const point: (PlotDatum & { location?: string }) | undefined =
                  event.points[0];

                const iso3 = point?.customdata;
                if (typeof iso3 !== "string" || !isIso3(iso3)) return;
                onSelectCountry(iso3);
              }}
            />
          </div>
          <ScatterStats show={show} onToggle={toggle} fit={fit} stats={stats} />
        </div>
      </div>
    </section>
  );
}
