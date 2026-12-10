import { useMemo } from "react";
import Plot from "react-plotly.js";
import type { Config, Data, Layout, PlotDatum, PlotMouseEvent } from "plotly.js";
import { isIso3, type Iso3 } from "@/data";
import { DOT_POSITIONS, useMapView } from "@/hooks/useMapView";
import { useMapSettings } from "@/hooks/useMapSettings";
import { useSelectedCountry } from "@/hooks/useSelectedCountry";
import { useElementSize } from "@/hooks/useElementSize";
import { COLORS } from "@/lib/colors";
import { baseTraces, colorAxis, isDot } from "@/lib/mapTraces";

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

/* Plotly draws a geo map inside a frame with the projection's own shape: the whole world in natural earth is
about 1.92 times as wide as it is tall. Everything outside that frame is clipped, so in a taller box the map
(even zoomed in) gets cut off at the top and bottom. Showing fewer degrees of longitude makes the frame
narrower for its height; this works out how many degrees give the box's own shape, so the map fills it. */
const NATURAL_EARTH_ASPECT = 1.92;

function longitudeSpan(width: number, height: number): number {
  if (!width || !height) return 360; // not measured yet
  return Math.min(360, (360 * (width / height)) / NATURAL_EARTH_ASPECT); // wider than the world: show it all
}

const config: Partial<Config> = {
  displaylogo: false,
  responsive: true,
};

export default function WorldMap() {
  const { activeIndicator, activeBreakdown, activeGroup, filter } = useMapSettings();
  const { selectedCountry, selectCountry } = useSelectedCountry();
  const { view, handleUserMove } = useMapView(selectedCountry);
  const highlightedCountries = filter.matchingCountries;
  const { ref: wrapperRef, width, height } = useElementSize<HTMLElement>();
  const span = longitudeSpan(width, height);
  /* Plotly's zoom fills the frame with the span, so at Plotly's scale 1 a narrowed span would crop the world.
  useMapView's scale stays "1 = the whole world fits" (and a country's zoom keeps showing the same area):
  it's multiplied by this on the way to Plotly, and a user's zoom is divided by it on the way back. */
  const worldFit = span / 360;

  const data = useMemo(
    () => [
      ...baseTraces(activeIndicator, activeBreakdown, activeGroup),
      ...filterHighlightTraces(highlightedCountries),
      ...selectionTraces(selectedCountry),
    ],
    [activeIndicator, activeBreakdown, activeGroup, highlightedCountries, selectedCountry],
  );

  const plotLayout = useMemo(
    (): Partial<Layout> => ({
      ...layout,
      coloraxis: colorAxis(activeIndicator),
      geo: {
        ...layout.geo,
        center: {
          lat: view.lat,
          lon: view.lon,
        },
        projection: {
          type: "natural earth",
          scale: view.scale * worldFit,
          rotation: { lon: view.lon },
        },
        // Centred on the view, so the frame matches the box's shape (see longitudeSpan).
        lonaxis: { range: [view.lon - span / 2, view.lon + span / 2] },
      },
    }),
    [view, activeIndicator, span, worldFit],
  );

  return (
    <main className="map-wrapper" ref={wrapperRef}>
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
          selectCountry(iso3);
        }}
        onRelayout={(event) => {
          const lat = event["geo.center.lat"],
            lon = event["geo.center.lon"],
            scale = event["geo.projection.scale"];
          handleUserMove({
            lat: typeof lat === "number" ? lat : undefined,
            lon: typeof lon === "number" ? lon : undefined,
            scale: typeof scale === "number" ? scale / worldFit : undefined, // back to useMapView's scale
          });
        }}
      />
    </main>
  );
}
