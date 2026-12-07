import type { Data, Layout } from "plotly.js";
import { Breakdowns, getEstimates, ISO3_CODES, Indicators, Participants, type BreakdownKey, type Indicator, type IndicatorKey, type Iso3 } from "@/data";
import { DOT_POSITIONS } from "@/hooks/useMapView";
import { COLORS } from "@/lib/colors";
import { signed } from "@/lib/format";

/* What the map draws for each indicator it can show: the coloured countries and dots, the grey
"no data" countries, and the colour scale. */

type ColorAxis = Partial<Layout>["coloraxis"];

type MapStyle = {
  format: (value: number) => string; // a value, as the hover text and colour bar show it
  formatMargin: (margin: number) => string; // the ± part of the hover text
  colorAxis: () => ColorAxis; // given every country's value
};

/* Shared by every colour bar: a thin horizontal bar under the map. */
const COLORBAR = {
  orientation: "h",
  x: 0.5,
  xanchor: "center",
  y: 0,
  yanchor: "top",
  len: 0.5,
  thickness: 10,
  outlinewidth: 0,
  tickfont: { size: 11, color: COLORS.textSecondary },
} as const;

const colorbarTitle = (text: string) => ({ text, side: "top", font: { size: 12 } }) as const;

// Styles for the % use AI for x purpose, (summarize, research, draft, learn)
function aiPurposeStyle(title: string): MapStyle {
  return {
    format: (value) => `${value.toFixed(1)}%`,
    formatMargin: (margin) => `${margin.toFixed(1)}%`,
    colorAxis: () => {
      const ticks = [25, 50, 75, 100];
      return {
        colorscale: "Reds",
        cmin: 25,
        cmax: 100,
        colorbar: {
          ...COLORBAR,
          title: colorbarTitle(title),
          tickvals: ticks,
          ticktext: ticks.map((tick) => `${tick}%`),
        },
      };
    },
  };
}

/* ------ Edit this to adjust the map's styles for each indicator ------ */
const MAP_STYLES = {
  AIUSESCH: {
    format: (value) => signed(value),
    formatMargin: (margin) => margin.toFixed(2),
    colorAxis: () => {
      const limit = 0.7;
      const ticks = [-limit, 0, limit];
      return {
        colorscale: "RdBu", // Plotly's built-in diverging scale: blue (less AI use), grey at 0, red (more)
        cmin: -limit,
        cmax: limit,
        colorbar: {
          ...COLORBAR,
          title: colorbarTitle("Less AI use ← → More AI use"),
          tickvals: ticks,
          ticktext: ticks.map((tick) => signed(tick)),
        },
      };
    },
  },

  USE_AI: {
    format: (value) => `${value.toFixed(1)}%`,
    formatMargin: (margin) => `${margin.toFixed(1)}%`,
    colorAxis: () => {
      const cmin = 50;
      const cmax = 100;
      const ticks = [cmin, (cmin + cmax) / 2, cmax];
      return {
        colorscale: "Reds", // Plotly's built-in, ending in the same red as RdBu, so "more AI use" is red on both maps
        cmin,
        cmax,
        colorbar: {
          ...COLORBAR,
          title: colorbarTitle("% of students who use AI for schoolwork"),
          tickvals: ticks,
          ticktext: ticks.map((tick) => `${tick}%`),
        },
      };
    },
  },

  USE_AI_SUMMARISE: aiPurposeStyle("% of students who use AI to summarise texts they had to read"),
  USE_AI_RESEARCH: aiPurposeStyle("% of students who use AI to research a new topic"),
  USE_AI_DRAFT: aiPurposeStyle("% of students who use AI to draft writing assignments"),
  USE_AI_LEARN: aiPurposeStyle("% of students who use AI to help them learn"),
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
  const asDots = withData.filter(isDot);

  /* The text that shows when you hover over a country. */
  function hoverText(code: Iso3): string {
    const country = Participants[code];
    const value = estimates[code]?.value;
    const se = estimates[code]?.se;

    const lines = [`<b>${country.name}</b>`];
    if (value == null || se == null) {
      lines.push("Took part in PISA 2025, but has no AI data");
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
      name: "No AI data",
      showlegend: true,
      locationmode: "ISO-3",
      locations: withoutData,
      z: withoutData.map(() => 0),
      colorscale: [
        [0, COLORS.noData],
        [1, COLORS.noData],
      ],
      showscale: false,
      marker: { line: { color: COLORS.surface, width: 0.5 } },
      hovertext: withoutData.map(hoverText),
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
