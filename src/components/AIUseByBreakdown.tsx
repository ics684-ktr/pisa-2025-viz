import Plot from "react-plotly.js";
import type { Config, Data, Layout } from "plotly.js";
import { useSelectedCountry } from "@/hooks/useSelectedCountry";
import { Participants, Breakdowns, type Iso3, type BreakdownKey, type IndicatorKey } from "@/data";
import { groupShortLabel } from "@/lib/mapTraces";
import { useMemo } from "react";
import { useMapSettings } from "@/hooks/useMapSettings";
import { COLORS } from "@/lib/colors"

function getTraces(
  indicator: IndicatorKey,
  country: Iso3 | null,
  breakdown: BreakdownKey,
  pos: "top" | "bottom",
): Data[] {
  const groups = Breakdowns[indicator]?.[breakdown].groups ?? null;
  if (!groups) return [];
  const x = Object.values(groups).map(indicator => {
    const estimate = country ? indicator.countries[country] : indicator.oecd_average;
    return estimate?.value ?? null;
  }).filter(x => x !== null);
  const error_x = Object.values(groups).map(indicator => {
    const estimate = country ? indicator.countries[country] : indicator.oecd_average;
    return estimate?.se ?? null;
  }).filter(x => x !== null);
  const y = Object.entries(groups).map(([groupKey, group]) => groupShortLabel(groupKey, group));

  return [
    {
      name: "asd",
      type: "scatter",
      x,
      y,
      error_x: {
        type: "data",
        array: error_x.map(e => e * 1.96),
        visible: true,
      },
      ...(pos === "bottom" && { xaxis: "x2" }),
      ...(pos === "bottom" && { yaxis: "y2" }),
      mode: "markers",
      marker: {
        size: 8,
      },
    }
  ];
}

const initialLayout: Layout = {
  autosize: true,
  barmode: "group",
  // Same frame as the outcomes chart; t leaves room for the top panel's title.
  margin: { t: 24, r: 16, b: 40, l: 56 },
  paper_bgcolor: "#fff",
  plot_bgcolor: "#fff",
  font: { family: "system-ui, sans-serif", color: COLORS.text },
  xaxis: {
    range: [0, 100],
    fixedrange: true,
    gridcolor: COLORS.border,
    zerolinecolor: COLORS.border, // 0% is just the axis's start, not a reference line
  },
  xaxis2: {
    range: [0, 100],
    fixedrange: true,
    gridcolor: COLORS.border,
    zerolinecolor: COLORS.border,
  },
  // Group names are on the y axes: no grid lines, and automargin so long names aren't cut off.
  yaxis: { fixedrange: true, showgrid: false, automargin: true },
  yaxis2: { fixedrange: true, showgrid: false, automargin: true },
  hovermode: "closest",
  dragmode: false,
  legend: {
    orientation: "h",
    yanchor: "bottom",
    y: 1.1,
    itemclick: false,
    itemdoubleclick: false
  },
  grid: {
    rows: 2,
    columns: 1,
    pattern: "independent",
    ygap: 0.3, // room for the bottom panel's title under the top panel's axis
  },
  // Each title sits just above its own subplot's top-left corner ("x domain"/"y domain" = that subplot's box).
  annotations: [
    {
      "text": "% use AI",
      xref: "x domain",
      yref: "y domain",
      x: 0,
      y: 1,
      xanchor: "left",
      yanchor: "bottom",
      showarrow: false,
      font: { size: 12, color: COLORS.textSecondary },
    },
    {
      "text": "% assessed AI in class",
      xref: "x2 domain",
      yref: "y2 domain",
      x: 0,
      y: 1,
      xanchor: "left",
      yanchor: "bottom",
      showarrow: false,
      font: { size: 12, color: COLORS.textSecondary },
    }
  ],
};

const config: Config = { displayModeBar: false };

export default function AIUseByBreakdown() {
  const { selectedCountry } = useSelectedCountry();
  const { activeBreakdown } = useMapSettings();

  const data: Data[] = useMemo(() => {
    const useAIData = getTraces("USE_AI", selectedCountry, activeBreakdown ?? "ses", "top");
    const assessAIData = getTraces("ASSESS_AI_OUTPUT", selectedCountry, activeBreakdown ?? "ses", "bottom");
    return [
      ...useAIData,
      ...assessAIData,
    ]
  }, [selectedCountry, activeBreakdown]);

  const layout: Layout = useMemo(() => {
    return initialLayout;
  }, [])

  // The breakdown shown, for the title (the map's, or socio-economic status when the map has none).
  const breakdownLabel = Breakdowns.USE_AI?.[activeBreakdown ?? "ses"].label ?? "";

  return (
    <section className="breakdown-chart" aria-label="AI use and assessing AI by student group">
      <h2 className="chart-title">AI use and assessing AI by {breakdownLabel.toLowerCase()}</h2>
      <p className="chart-place">{(selectedCountry && Participants[selectedCountry].name) || "OECD average"}</p>
      <div className="breakdown-chart__plot">
        <Plot
          data={data}
          layout={layout}
          config={config}
          useResizeHandler
          style={{ width: "100%", height: "100%" }}
        />
      </div>
    </section>
  )
}
