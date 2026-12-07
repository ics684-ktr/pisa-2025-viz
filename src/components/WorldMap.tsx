import { useMemo } from "react";
import Plot from "react-plotly.js";
import type { Config, Data, Layout, PlotDatum, PlotMouseEvent } from "plotly.js";
import { isIso3, type BreakdownKey, type Iso3 } from "@/data";
import { DOT_POSITIONS, type MapView } from "@/hooks/useMapView";
import { COLORS } from "@/lib/colors";
import { baseTraces, colorAxis, isDot, type MapIndicator } from "@/lib/mapTraces";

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
  selectedIndicator: MapIndicator;
  selectedBreakdown: BreakdownKey | null;
  activeGroup: string | null; // the group shown, or null for the whole indicator
  selectedCountry: Iso3 | null;
  highlightedCountries: Iso3[];
  onSelectCountry: (iso3: Iso3) => void;
  onUserMove: (change: Partial<MapView>) => void;
};

export default function WorldMap({
  view,
  selectedIndicator,
  selectedBreakdown,
  activeGroup: activeGroup,
  selectedCountry,
  highlightedCountries,
  onSelectCountry,
  onUserMove,
}: Props) {
  const data = useMemo(
    () => [
      ...baseTraces(selectedIndicator, selectedBreakdown, activeGroup),
      ...filterHighlightTraces(highlightedCountries),
      ...selectionTraces(selectedCountry),
    ],
    [selectedIndicator, selectedBreakdown, activeGroup, highlightedCountries, selectedCountry],
  );

  const plotLayout = useMemo(
    (): Partial<Layout> => ({
      ...layout,
      coloraxis: colorAxis(selectedIndicator),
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
    }),
    [view, selectedIndicator],
  );

  return (
    <main className="map-wrapper">
      <Plot
        data={data}
        layout={plotLayout}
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
