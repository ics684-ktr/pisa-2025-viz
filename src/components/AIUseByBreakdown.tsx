import Plot from "react-plotly.js";
import type { Config, Data, Layout } from "plotly.js";
import { useSelectedCountry } from "@/hooks/useSelectedCountry";
import { Participants, Breakdowns, getGroups, type Breakdown, type Iso3, type BreakdownKey, type IndicatorKey } from "@/data";
import { groupShortLabel } from "@/lib/mapTraces";
import { useMemo, useState } from "react";
import { useMapSettings } from "@/hooks/useMapSettings";
import { COLORS } from "@/lib/colors"
import ChartToggles from "@/components/ChartToggles";
import InfoTip from "@/components/InfoTip";

// The chart's two toggles (from issue #3): the OECD average's rings beside a country, and the error margins.
type ChartSettings = {
  oecd: boolean; // only matters when a country is selected; otherwise the OECD average is the chart's own dots
  errorBars: boolean;
};

const DEFAULT_SETTINGS: ChartSettings = { oecd: true, errorBars: true };

function placeName(place: Iso3 | null): string {
  return place ? Participants[place].name : "OECD average";
}

// One group's row: its label, and the place's value with its 95% margin of error (null when missing).
type Point = { label: string; value: number | null; margin: number | null };

/* Every group of the breakdown for one place (a country, or the OECD average when null), in the JSON's order.
Missing values stay null rather than being filtered out, so each value stays on its own group's row. */
function getPoints(groups: Breakdown["groups"], place: Iso3 | null, selectedGroup: string | null): Point[] {
  return Object.entries(groups).map(([groupKey, group]) => {
    const estimate = place ? group.countries[place] : group.oecd_average;
    const label = groupShortLabel(groupKey, group);
    return {
      label: groupKey === selectedGroup ? `<b>${label}</b>` : label, // Plotly renders <b> in tick labels
      value: estimate?.value ?? null,
      margin: estimate?.se == null ? null : 1.96 * estimate.se,
    };
  });
}

/* One place's dots in one panel. "main" is the place the chart is about: filled, labelled with its values.
"reference" is the OECD average drawn behind a selected country: hollow rings, no labels. */
function dotTrace(points: Point[], place: Iso3 | null, role: "main" | "reference", pos: "top" | "bottom", showlegend: boolean, errorBars: boolean): Data {
  const color = role === "reference" || !place ? COLORS.textSecondary : COLORS.selection;
  return {
    type: "scatter",
    name: placeName(place),
    showlegend,
    xaxis: pos === "bottom" ? "x2" : "x",
    yaxis: pos === "bottom" ? "y2" : "y",
    x: points.map(p => p.value),
    y: points.map(p => p.label),
    mode: role === "main" ? "markers+text" : "markers",
    text: role === "main" ? points.map(p => (p.value == null ? "" : `${p.value.toFixed(1)}%`)) : undefined,
    textposition: "top center",
    textfont: { size: 11, color: COLORS.textSecondary },
    cliponaxis: false, // a label near 100% may overhang the plot area
    hovertext: points.map(p =>
      `${p.label}<br>${placeName(place)}: ${p.value == null ? "no data" : `${p.value.toFixed(1)}%`}${p.margin == null ? "" : ` ± ${p.margin.toFixed(1)}`}`),
    hovertemplate: "%{hovertext}<extra></extra>",
    error_x: {
      type: "data",
      array: points.map(p => p.margin),
      visible: errorBars,
      color,
      thickness: role === "main" ? 1.5 : 1,
      width: 4,
    },
    marker: role === "main"
      ? { size: 9, color }
      : { size: 11, color: "rgba(0,0,0,0)", line: { color, width: 1.5 } },
  };
}

function getTraces(
  indicator: IndicatorKey,
  country: Iso3 | null,
  breakdown: BreakdownKey,
  pos: "top" | "bottom",
  selectedGroup: string | null, // the group shown on the map, bolded here; null when the map has no breakdown
  settings: ChartSettings,
): Data[] {
  const groups = Breakdowns[indicator]?.[breakdown].groups ?? null;
  if (!groups) return [];

  const showOECD = country !== null && settings.oecd;

  // Only the top panel's traces go in the legend, so each place is listed once for both panels.
  const showlegend = pos === "top";
  return [
    // OECD rings first, so the country's dots draw on top of them.
    ...(showOECD ? [dotTrace(getPoints(groups, null, selectedGroup), null, "reference", pos, showlegend, settings.errorBars)] : []),
    dotTrace(getPoints(groups, country, selectedGroup), country, "main", pos, showlegend, settings.errorBars),
  ];
}

const initialLayout: Layout = {
  autosize: true,
  barmode: "group",
  // Same frame as the outcomes chart; t leaves room for the top panel's title.
  margin: { t: 46, r: 24, b: 40, l: 56 }, // t: room for the raised legend; r: room for the "100%" tick label
  paper_bgcolor: "rgba(0,0,0,0)",
  plot_bgcolor: "#fff",
  font: { family: "system-ui, sans-serif", color: COLORS.text },
  // Both panels share the same 0-100% scale, so only the bottom one shows the numbers.
  xaxis: {
    range: [0, 100],
    dtick: 25,
    showticklabels: false,
    fixedrange: true,
    gridcolor: COLORS.border,
    zerolinecolor: COLORS.border, // 0% is just the axis's start, not a reference line
  },
  xaxis2: {
    range: [0, 100],
    dtick: 25,
    ticksuffix: "%",
    fixedrange: true,
    gridcolor: COLORS.border,
    zerolinecolor: COLORS.border,
  },
  /* Group names are on the y axes: a faint dotted guide along each row leads the eye from the name to its dots;
  automargin so long names aren't cut off; reversed so the first group (e.g. disadvantaged, rural) is on top. */
  // (Their range, reversed, is set in the component: it depends on the number of groups.)
  yaxis: { fixedrange: true, gridcolor: COLORS.border, griddash: "dot", automargin: true },
  yaxis2: { fixedrange: true, gridcolor: COLORS.border, griddash: "dot", automargin: true },
  hovermode: "closest",
  dragmode: false,
  // At the right, raised a little above the top panel's title line so it doesn't crowd the plot.
  legend: {
    orientation: "h",
    x: 1,
    xanchor: "right",
    y: 1.08,
    yanchor: "bottom",
    font: { size: 12, color: COLORS.textSecondary },
    itemclick: false,
    itemdoubleclick: false
  },
  grid: {
    rows: 2,
    columns: 1,
    pattern: "independent",
    ygap: 0.22, // room for the bottom panel's title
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

type Props = {
  showToggles?: boolean
}

export default function AIUseByBreakdown({ showToggles = true }: Props) {
  const { selectedCountry } = useSelectedCountry();
  const { activeBreakdown, activeGroup } = useMapSettings();
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  function updateSettings(changes: Partial<ChartSettings>) {
    setSettings(prev => ({ ...prev, ...changes }));
  }

  const data: Data[] = useMemo(() => {
    const useAIData = getTraces("USE_AI", selectedCountry, activeBreakdown ?? "ses", "top", activeGroup, settings);
    const assessAIData = getTraces("ASSESS_AI_OUTPUT", selectedCountry, activeBreakdown ?? "ses", "bottom", activeGroup, settings);
    return [
      ...useAIData,
      ...assessAIData,
    ]
  }, [selectedCountry, activeBreakdown, activeGroup, settings]);

  // Each row gets the same room whether a breakdown has two groups or three, so the chart grows with it.
  const groupCount = Object.keys(getGroups("USE_AI", activeBreakdown ?? "ses") ?? {}).length;
  const plotHeight = 90 + 2 * (36 + groupCount * 44);

  /* The rows' range, reversed so the first group is on top: rows sit at 0, 1, 2, … and the extra room above the
  first row (−0.8) keeps its value labels clear of the panel title; the room below the last keeps it off the axis. */
  const layout: Layout = useMemo(() => {
    const range: [number, number] = [groupCount - 0.4, -0.8];
    return {
      ...initialLayout,
      yaxis: { ...initialLayout.yaxis, range },
      yaxis2: { ...initialLayout.yaxis2, range },
    };
  }, [groupCount]);

  // The breakdown shown, for the title (the map's, or socio-economic status when the map has none).
  const breakdownLabel = Breakdowns.USE_AI?.[activeBreakdown ?? "ses"].label ?? "";

  return (
    <section className="breakdown-chart" aria-label="AI use and assessing AI by student group">
      <div className="chart-head">
        <h2 className="chart-title">AI use and assessing AI by {breakdownLabel.toLowerCase()}</h2>
        <InfoTip label="this chart">
          See potential disparities of AI use and assessing AI between groups of students. Choose a breakdown in the top bar of the map and a country to compare that country's groups; without them, the chart shows socio-economic status and the OECD average.<br />
          <b>Top:</b> % of students who use AI for schoolwork.<br />
          <b>Bottom:</b> % of students who were asked to assess AI output in class at least sometimes.
        </InfoTip>
      </div>
      <p className="chart-place">{(selectedCountry && Participants[selectedCountry].name) || "OECD average"}</p>
      <div className="breakdown-chart__plot" style={{ height: plotHeight }}>
        <Plot
          data={data}
          layout={layout}
          config={config}
          useResizeHandler
          style={{ width: "100%", height: "100%" }}
        />
      </div>
      {showToggles && <ChartToggles
        toggles={[
          {
            label: "95% error bars",
            checked: settings.errorBars,
            onChange: errorBars => updateSettings({ errorBars })
          },
          {
            label: "OECD average",
            checked: settings.oecd || !selectedCountry,
            onChange: oecd => updateSettings({ oecd }),
            disabled: !selectedCountry,
          },
        ]}
      />}
    </section>
  )
}
