import { useMemo } from "react";
import Plot from "react-plotly.js";
import type { Config, Data, Layout, PlotDatum, PlotMouseEvent } from "plotly.js";
import { Participants, AIUseIndex, isIso3, withAIUseData, withoutAIUseData, type Iso3 } from "@/data";
import { DOT_POSITIONS, type MapView } from "@/hooks/useMapView";
import { COLORS } from "@/lib/colors";
import { signed } from "@/lib/format";

const isDot = (code: Iso3) => code in DOT_POSITIONS;

const asShapes = withAIUseData.filter((code) => !isDot(code));
const asDots = withAIUseData.filter(isDot);

/* Make the scale symmetric around 0 and just wide enough for the most extreme country,
rounded up to the next 0.1 (e.g. Japan at -0.69 gives -0.7 to +0.7). */
const largestValue = Math.max(
  ...withAIUseData.map((code) => Math.abs(AIUseIndex[code]?.value ?? 0)),
);
const SCALE_LIMIT = Math.ceil(largestValue * 10) / 10;
const ticks = [-SCALE_LIMIT, 0, SCALE_LIMIT];

const HOVER_TEMPLATE = "%{hovertext}<extra></extra>";

/* The text that shows when you hover over a country. */
function hoverText(code: Iso3): string {
  const country = Participants[code];
  const aiusesch = AIUseIndex[code];
  if (!aiusesch) return "";

  const lines = [`<b>${country.name}</b>`];
  if (aiusesch.value === null || aiusesch.se === null) {
    lines.push("Took part in PISA 2025, but has no AI data");
  } else {
    // ± 1.96 standard errors is the 95% confidence interval
    // https://medium.com/@alfie.baines/statistical-significance-in-1000-words-why-1-96-rules-research-c11d515b17e7
    lines.push(
      `AI use index: ${signed(aiusesch.value)} ± ${(1.96 * aiusesch.se).toFixed(
        2,
      )}`,
    );
  }
  if (country.caution) lines.push("Caution: PISA sampling standards not met");
  return lines.join("<br>");
}

const baseTraces: Data[] = [
  {
    type: "choropleth",
    name: "No AI data",
    showlegend: true,
    locationmode: "ISO-3",
    locations: withoutAIUseData,
    z: withoutAIUseData.map(() => 0),
    colorscale: [
      [0, COLORS.noData],
      [1, COLORS.noData],
    ],
    showscale: false,
    marker: { line: { color: COLORS.surface, width: 0.5 } },
    hovertext: withoutAIUseData.map(hoverText),
    hovertemplate: HOVER_TEMPLATE,
  },
  {
    type: "choropleth",
    name: "AI use index",
    locationmode: "ISO-3",
    locations: asShapes,
    z: asShapes.map((e) => AIUseIndex[e]?.value ?? null),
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
      color: asDots.map((code) => AIUseIndex[code]?.value ?? 0),
      coloraxis: "coloraxis",
      line: { color: COLORS.textSecondary, width: 1 },
    },
    showlegend: false,
    hovertext: asDots.map(hoverText),
    hovertemplate: HOVER_TEMPLATE,
  },
];

/* A transparent copy of some countries that only draws their outline. */
function outline(locations: string[], color: string, width: number): Data {
  return {
    type: "choropleth",
    locationmode: "ISO-3",
    locations,
    z: locations.map(() => 0),
    zmin: 0,
    zmax: 1,
    colorscale: [
      [0, "rgba(0,0,0,0)"],
      [1, "rgba(0,0,0,0)"],
    ],
    showscale: false,
    showlegend: false,
    marker: { line: { color, width } },
    hoverinfo: "skip",
  };
}

function filterHighlightTraces(matching: Iso3[]): Data[] {
  const shapes = matching.filter((code) => !isDot(code));
  const dots = matching.filter(isDot);

  return [
    // soft golden color around the edge of matched country
    ...[
      //to make it looks light
      { width: 10, color: "rgba(255, 210, 110, 0.10)" },
      { width: 6, color: "rgba(255, 220, 140, 0.22)" },
      { width: 3, color: "rgba(255, 235, 180, 0.65)" },
      { width: 1.5, color: "#FFF4D6" },
    ].map(({ width, color }) => outline(shapes, color, width)),

    // Golden rings around matched smaller countries.
    {
      type: "scattergeo",
      mode: "markers",
      lat: dots.map((entry) => DOT_POSITIONS[entry]?.lat ?? null),
      lon: dots.map((entry) => DOT_POSITIONS[entry]?.lon ?? null),
      marker: {
        size: 14,
        symbol: "circle-open",
        color: "#F2C66D",
        line: { width: 2.5 },
      },
      showlegend: false,
      hoverinfo: "skip",
    },
  ];
}

// Highlight the country selected on the map or through search with purple colored line.
function selectionTraces(iso3: Iso3 | null): Data[] {
  if (!iso3) return [];

  const dot = DOT_POSITIONS[iso3];
  if (dot) {
    return [
      {
        type: "scattergeo",
        mode: "markers",
        lat: [dot.lat],
        lon: [dot.lon],
        marker: {
          size: 19,
          symbol: "circle-open",
          color: COLORS.selection,
          line: { width: 3 },
        },
        showlegend: false,
        hoverinfo: "skip",
      },
    ];
  }

  return [
    { width: 10, color: "rgba(116, 37, 187, 0.16)" },
    { width: 6, color: "rgba(139, 62, 207, 0.34)" },
    { width: 3, color: "rgba(116, 37, 187, 0.85)" },
    { width: 1.5, color: "#E9C7FF" },
  ].map(({ width, color }) => outline([iso3], color, width));
}

const layout: Partial<Layout> = {
  autosize: true,
  font: { family: "system-ui, sans-serif", color: COLORS.text },
  paper_bgcolor: COLORS.surface,
  margin: { t: 0, r: 0, b: 0, l: 0 },
  showlegend: true,
  legend: {
    x: 0,
    xanchor: "left",
    y: 0,
    yanchor: "bottom", // bottom-left corner of the map, over the ocean
    bgcolor: "rgba(0,0,0,0)",
    font: { size: 12, color: COLORS.textSecondary },
  },
  geo: {
    projection: { type: "natural earth" },
    showframe: false,
    showcoastlines: true, // outlines the light grey land against the near-white ocean
    coastlinecolor: "#c3c2b7",
    coastlinewidth: 0.5,
    showland: true,
    landcolor: COLORS.noData,
    showcountries: true,
    countrycolor: COLORS.surface,
    countrywidth: 0.5,
    showsubunits: false,
    bgcolor: COLORS.surface,
  },
  coloraxis: {
    colorscale: "RdBu", // Plotly's built-in diverging scale: blue (less AI use), grey at 0, red (more)
    cmin: -SCALE_LIMIT,
    cmax: SCALE_LIMIT,
    colorbar: {
      orientation: "h",
      x: 0.5,
      xanchor: "center",
      y: 0,
      yanchor: "top",
      len: 0.5,
      thickness: 10,
      outlinewidth: 0,
      title: {
        text: "Less AI use ← → More AI use",
        side: "top",
        font: { size: 12 },
      },
      tickvals: ticks,
      ticktext: ticks.map((tick) => signed(tick)),
      tickfont: { size: 11, color: COLORS.textSecondary },
    },
  },
  hoverlabel: {
    bgcolor: COLORS.surface,
    bordercolor: COLORS.border,
    font: { color: COLORS.text, size: 13 },
    align: "left",
  },
};

const config: Partial<Config> = {
  displaylogo: false,
  responsive: true,
};

type Props = {
  view: MapView;
  selectedCountry: Iso3 | null;
  highlightedCountries: Iso3[];
  onSelectCountry: (iso3: Iso3) => void;
  onUserMove: (change: Partial<MapView>) => void;
};

export default function WorldMap({
  view,
  selectedCountry,
  highlightedCountries,
  onSelectCountry,
  onUserMove,
}: Props) {
  const data = useMemo(
    () => [
      ...baseTraces,
      ...filterHighlightTraces(highlightedCountries),
      ...selectionTraces(selectedCountry),
    ],
    [highlightedCountries, selectedCountry],
  );

  return (
    <main className="map-wrapper">
      <Plot
        data={data}
        layout={{
          ...layout,
          geo: {
            ...layout.geo,
            center: {
              lat: view.lat,
              lon: view.lon,
            },
            projection: {
              type: "natural earth",
              scale: view.scale,
              rotation: { lon: view.lon },
            },
          },
        }}
        config={config}
        useResizeHandler
        style={{ width: "100%", height: "100%" }}
        //event handler for clicking on the map
        onClick={(event: PlotMouseEvent) => {
          if (!event?.points.length) return;
          const point: (PlotDatum & { location?: string }) | undefined =
            event.points[0];

          const iso3 =
            point?.location ??
            (typeof point?.customdata === "string" ? point.customdata : null);
          if (!iso3 || !isIso3(iso3)) return;
          onSelectCountry(iso3);
        }}
        onRelayout={(event) => {
          const lat = event["geo.center.lat"],
            lon = event["geo.center.lon"],
            scale = event["geo.projection.scale"];
          onUserMove({
            lat: typeof lat === "number" ? lat : undefined,
            lon: typeof lon === "number" ? lon : undefined,
            scale: typeof scale === "number" ? scale : undefined,
          });
        }}
      />
    </main>
  );
}
