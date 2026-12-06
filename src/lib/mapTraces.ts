import type { Data, Layout } from "plotly.js";
import { ISO3_CODES, Participants, type Indicator, type IndicatorKey, type Iso3 } from "@/data";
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
} satisfies Partial<Record<IndicatorKey, MapStyle>>;

/* The indicators the map knows how to draw. */
export type MapIndicator = keyof typeof MAP_STYLES;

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

/* The coloured countries and dots, and the grey "no data" countries. `indicator` picks the
formatting; `activeEstimates` is what's drawn: the whole indicator, or one group of a breakdown. */
export function baseTraces(
  indicator: MapIndicator,
  activeEstimates: Indicator,
): Data[] {
  const style = MAP_STYLES[indicator];
  const { label, countries: estimates } = activeEstimates;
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
      lines.push(`${label}: ${style.format(value)} ± ${style.formatMargin(1.96 * se)}`);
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
      name: label,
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
