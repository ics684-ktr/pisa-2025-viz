import type { Data, Layout } from "plotly.js";
import { Breakdowns, getEstimates, ISO3_CODES, Indicators, Participants, type BreakdownKey, type Indicator, type IndicatorKey, type Iso3, type ScoreIndicator } from "@/data";
import { DOT_POSITIONS } from "@/hooks/useMapView";
import { COLORS } from "@/lib/colors";
import { signed } from "@/lib/format";

/* What the map draws for each indicator it can show: the coloured countries and dots, the grey
"no data" countries, and the colour scale. */

type ColorAxis = Partial<Layout>["coloraxis"];

// The map styles for a given indicator.
type MapStyle = {
  format: (value: number) => string; // a value, as the hover text and colour bar show it
  formatMargin: (margin: number) => string; // the ± part of the hover text
  // possible colorscales found here: https://plotly.com/javascript/reference/layout/coloraxis/#layout-coloraxis-colorscale
  colorAxis: () => ColorAxis;
  noData: { legend: string; hover: string }; // what grey countries mean on this map
};

/* Shared by every colour bar: a thin horizontal bar under the map. */
/* Floats over the bottom of the map, like the "No AI data" legend, rather than below it: a colour bar outside
the plot area would shrink the map to make room, leaving empty strips around it. The translucent background
keeps it readable over land. */
const COLORBAR = {
  orientation: "h",
  x: 0.5,
  xanchor: "center",
  y: 0,
  yanchor: "bottom",
  bgcolor: "rgba(252, 252, 251, 0.85)", // COLORS.surface, see-through
  xpad: 24, // wide enough for the end tick labels to sit on the background too
  len: 0.5,
  thickness: 10,
  outlinewidth: 0,
  tickfont: { size: 11, color: COLORS.textSecondary },
} as const;

/* What grey countries mean on the AI maps. */
const AI_NO_DATA = { legend: "No AI data", hover: "Took part in PISA 2025, but has no AI data" };

// Common plot styling helpers
const colorbarTitle = (text: string) => ({ text, side: "top", font: { size: 12 } }) as const;
const scaleAroundAverage = (average: number, halfRange: number) => ({
  cmin: average - halfRange,
  cmax: average + halfRange,
});

/* A tick on a colour bar: a plain value, or a value with a label on a second line under it. */
type Tick = number | { value: number; label: string };

/* The colour bar's tickvals and ticktext from one list, each value written with `format`. */
function colorbarTicks(ticks: Tick[], format: (value: number) => string) {
  return {
    tickvals: ticks.map((tick) => (typeof tick === "number" ? tick : tick.value)),
    ticktext: ticks.map((tick) =>
      typeof tick === "number" ? format(tick) : `${format(tick.value)}<br>${tick.label}`,
    ),
  };
}

// Styles for the % use AI for x purpose, (summarize, research, draft, learn)
function aiPurposeStyle(title: string): MapStyle {
  return {
    format: (value) => `${value.toFixed(1)}%`,
    formatMargin: (margin) => `${margin.toFixed(1)}%`,
    colorAxis: () => {
      return {
        colorscale: "Reds",
        cmin: 25,
        cmax: 100,
        colorbar: {
          ...COLORBAR,
          title: colorbarTitle(title),
          ...colorbarTicks([25, 50, 75, 100], (tick) => `${tick}%`),
        },
      };
    },
    noData: AI_NO_DATA,
  };
}

// Styles for each subject's score (science, math, reading, computational problem-solving)
function scoreStyle(
  title: string,
  subject: ScoreIndicator,
  subjectName: string, // as the no-data hover says it, e.g. "math"
): MapStyle {
  return {
    format: (value) => `${value.toFixed(0)}`,
    formatMargin: (margin) => `${margin.toFixed(0)}`,
    colorAxis: () => {
      const OECDAverage = Indicators[subject].oecd_average.value;
      const { cmin, cmax } = scaleAroundAverage(OECDAverage, 150);
      return {
        colorscale: "Portland",
        cmin,
        cmax,
        colorbar: {
          ...COLORBAR,
          title: colorbarTitle(title),
          ...colorbarTicks(
            [cmin, { value: OECDAverage, label: "(OECD average)" }, cmax],
            (tick) => tick.toFixed(0),
          ),
        },
        reversescale: true,
      }
    },
    noData: { legend: "No score", hover: `Took part in PISA 2025, but has no ${subjectName} score` },
  };
}

/* ------ Edit this to adjust the map's styles for each indicator ------ */
const MAP_STYLES = {
  AIUSESCH: {
    format: (value) => signed(value),
    formatMargin: (margin) => margin.toFixed(2),
    colorAxis: () => {
      const limit = 0.7;
      return {
        colorscale: "RdBu", // Plotly's built-in diverging scale: blue (less AI use), grey at 0, red (more)
        cmin: -limit,
        cmax: limit,
        colorbar: {
          ...COLORBAR,
          title: colorbarTitle("Less AI use ← → More AI use"),
          ...colorbarTicks([-limit, { value: 0, label: "(OECD average)" }, limit], (tick) => signed(tick)),
        },
      };
    },
    noData: AI_NO_DATA,
  },

  USE_AI: {
    format: (value) => `${value.toFixed(1)}%`,
    formatMargin: (margin) => `${margin.toFixed(1)}%`,
    colorAxis: () => {
      const cmin = 25;
      const cmax = 100;
      return {
        colorscale: "Reds", // Plotly's built-in, ending in the same red as RdBu, so "more AI use" is red on both maps
        cmin,
        cmax,
        colorbar: {
          ...COLORBAR,
          title: colorbarTitle("% of students who use AI for schoolwork"),
          ...colorbarTicks([25, 50, 75, 100], (tick) => `${tick}%`),
        },
      };
    },
    noData: AI_NO_DATA,
  },

  USE_AI_SUMMARISE: aiPurposeStyle("% of students who use AI to summarise texts they had to read"),
  USE_AI_RESEARCH: aiPurposeStyle("% of students who use AI to research a new topic"),
  USE_AI_DRAFT: aiPurposeStyle("% of students who use AI to draft writing assignments"),
  USE_AI_LEARN: aiPurposeStyle("% of students who use AI to help them learn"),

  ASSESS_AI_OUTPUT: {
    format: (value) => `${value.toFixed(1)}%`,
    formatMargin: (margin) => `${margin.toFixed(1)}%`,
    colorAxis: () => {
      const cmin = 0;
      const cmax = 100;
      return {
        colorscale: "Viridis",
        cmin,
        cmax,
        colorbar: {
          ...COLORBAR,
          title: colorbarTitle("% of students who assessed AI in class"),
          ...colorbarTicks([0, 50, 100], (tick) => `${tick}%`),
        },
      };
    },
    noData: AI_NO_DATA,
  },

  SCIENCE_SCORES: scoreStyle("Mean science scores", "SCIENCE_SCORES", "science"),
  READING_SCORES: scoreStyle("Mean reading scores", "READING_SCORES", "reading"),
  MATHEMATICS_SCORES: scoreStyle("Mean math scores", "MATHEMATICS_SCORES", "math"),
  COMPUTATIONAL_PROBLEM_SOLVING_SCORES: scoreStyle(
    "Mean computational problem-solving scores",
    "COMPUTATIONAL_PROBLEM_SOLVING_SCORES",
    "computational problem-solving",
  ),
} satisfies Partial<Record<IndicatorKey, MapStyle>>;

/* The indicators the map knows how to draw. */
export type MapIndicator = keyof typeof MAP_STYLES;

/* A value as the map shows it, e.g. "+0.25" for the index or "85.1%" for a percentage. */
export function formatMapValue(indicator: MapIndicator, value: number): string {
  return MAP_STYLES[indicator].format(value);
}

/* Places too small for Plotly's world map, drawn as dots instead. */
export const isDot = (code: Iso3) => code in DOT_POSITIONS;

const HOVER_TEMPLATE = "%{hovertext}<extra></extra>";

/* Participants with and without a value in these estimates. */
function splitByData(estimates: Indicator["countries"]) {
  return {
    withData: ISO3_CODES.filter((code) => estimates[code]?.value != null),
    withoutData: ISO3_CODES.filter((code) => estimates[code]?.value == null),
  };
}

/* Short names for breakdown groups, used by the group buttons and the map's hover text. */
const GROUP_SHORT_LABELS: Record<string, string> = {
  girls: "Girls",
  boys: "Boys",
  disadvantaged: "Disadvantaged",
  advantaged: "Advantaged",
  non_immigrant: "Non-immigrant",
  immigrant: "Immigrant",
  lower_secondary: "Lower secondary",
  upper_secondary: "Upper secondary",
  vocational: "Vocational",
  general: "General",
  average: "Average",
  rural: "Rural",
  town: "Town",
  city: "City",
  public: "Public",
  private: "Private",
};

/* A group's short name, or its full label from the data if it has none. */
export function groupShortLabel(key: string, group: Indicator): string {
  return GROUP_SHORT_LABELS[key] ?? group.label;
}

/* What the map shows, for the hover text and legend. The indicator's label, plus the breakdown
and group when one is chosen, e.g. "Index of students' AI use for schoolwork (socio-economic
status: disadvantaged)". */
export function getHoverDescription(indicator: MapIndicator, breakdown: BreakdownKey | null, groupKey: string | null): string {
  const indicatorLabel = Indicators[indicator].label;
  const breakdownData = breakdown ? Breakdowns[indicator]?.[breakdown] : undefined;
  const group = groupKey !== null ? breakdownData?.groups[groupKey] : undefined;
  if (!breakdownData || !group || groupKey === null) return indicatorLabel;

  return `${indicatorLabel} (${breakdownData.label.toLowerCase()}: ${groupShortLabel(groupKey, group).toLowerCase()})`;
}

/* The coloured countries and dots, and the grey "no data" countries. `indicator` picks the
formatting; the breakdown and group pick what's drawn: the whole indicator, or one group. */
export function baseTraces(
  indicator: MapIndicator,
  breakdown: BreakdownKey | null,
  groupKey: string | null,
): Data[] {
  const style = MAP_STYLES[indicator];
  const estimates = getEstimates(indicator, breakdown, groupKey).countries;
  const hoverDescription = getHoverDescription(indicator, breakdown, groupKey);
  const { withData, withoutData } = splitByData(estimates);
  const asShapes = withData.filter((code) => !isDot(code));
  const asDots = withData.filter((code) => isDot(code));
  // Dot places without data stay dots (grey), not shapes: some have no shape at all, and for the ones
  // that cover only part of their country (e.g. Dushanbe) the shape would be the whole country.
  const noDataShapes = withoutData.filter((code) => !isDot(code));
  const noDataDots = withoutData.filter((code) => isDot(code));

  /* The text that shows when you hover over a country. */
  function hoverText(code: Iso3): string {
    const country = Participants[code];
    const value = estimates[code]?.value;
    const se = estimates[code]?.se;

    const lines = [`<b>${country.name}</b>`];
    if (value == null || se == null) {
      lines.push(style.noData.hover);
    } else {
      // ± 1.96 standard errors is the 95% confidence interval
      // https://medium.com/@alfie.baines/statistical-significance-in-1000-words-why-1-96-rules-research-c11d515b17e7
      lines.push(`${hoverDescription}: ${style.format(value)} ± ${style.formatMargin(1.96 * se)}`);
    }
    if (country.caution) lines.push("Caution: PISA sampling standards not met");
    return lines.join("<br>");
  }

  return [
    {
      type: "choropleth",
      name: style.noData.legend,
      showlegend: true,
      locationmode: "ISO-3",
      locations: noDataShapes,
      z: noDataShapes.map(() => 0),
      colorscale: [
        [0, COLORS.noData],
        [1, COLORS.noData],
      ],
      showscale: false,
      marker: { line: { color: COLORS.surface, width: 0.5 } },
      hovertext: noDataShapes.map(hoverText),
      hovertemplate: HOVER_TEMPLATE,
    },
    {
      type: "scattergeo",
      name: "Small places without data",
      mode: "markers",
      lat: noDataDots.map((code) => DOT_POSITIONS[code]?.lat ?? null),
      lon: noDataDots.map((code) => DOT_POSITIONS[code]?.lon ?? null),
      customdata: noDataDots.map((code) => code),
      marker: {
        size: 9,
        color: COLORS.noData,
        line: { color: COLORS.textSecondary, width: 1 },
      },
      showlegend: false,
      hovertext: noDataDots.map(hoverText),
      hovertemplate: HOVER_TEMPLATE,
    },
    {
      type: "choropleth",
      name: hoverDescription,
      locationmode: "ISO-3",
      locations: asShapes,
      z: asShapes.map((code) => estimates[code]?.value ?? null),
      coloraxis: "coloraxis",
      marker: { line: { color: COLORS.surface, width: 0.5 } },
      hovertext: asShapes.map(hoverText),
      hovertemplate: HOVER_TEMPLATE,
    },
    {
      type: "scattergeo",
      name: "Small places",
      mode: "markers",
      lat: asDots.map((code) => DOT_POSITIONS[code]?.lat ?? null),
      lon: asDots.map((code) => DOT_POSITIONS[code]?.lon ?? null),
      customdata: asDots.map((code) => code),
      marker: {
        size: 9,
        color: asDots.map((code) => estimates[code]?.value ?? 0),
        coloraxis: "coloraxis",
        line: { color: COLORS.textSecondary, width: 1 },
      },
      showlegend: false,
      hovertext: asDots.map(hoverText),
      hovertemplate: HOVER_TEMPLATE,
    },
  ];
}

export function colorAxis(key: MapIndicator): ColorAxis {
  return MAP_STYLES[key].colorAxis();
}
