import { parseAsString, useQueryState, useQueryStates } from "nuqs";
import Plot from "react-plotly.js";
import type {
  Config,
  Data,
  Layout,
  PlotDatum,
  PlotMouseEvent,
} from "plotly.js";
import {
  Participants,
  AIUseIndex,
  ScienceScores,
  OECDScienceAverage,
  Indicators,
  type IndicatorKey,
} from "@/data";
import { useEffect, useRef, useState, useMemo } from "react";
import CountrySearch from "@/components/CountrySearch";
import Countries from "@/countries_coordinates.json";

import ValueFilter from "@/components/ValueFilter";

import { linearRegression, linearRegressionLine } from "simple-statistics";
import pcorrtest from "@stdlib/stats-pcorrtest";

function joinedIndicatorKeys(xKey: IndicatorKey, yKey: IndicatorKey) {
  const xCountries = Indicators[xKey].countries;
  const yCountries = Indicators[yKey].countries;

  return Object.keys(Participants)
    .map((iso3) => {
      const country = Participants[iso3];
      const x = xCountries[iso3];
      const y = yCountries[iso3];
      if (!country || !x || !y || x.value === null || y.value === null)
        return null;
      return { iso3, country, x, y };
    })
    .filter((d) => d !== null);
}

const indicatorKeys = Object.keys(Indicators) as IndicatorKey[];

const COUNTRY_CODES = Object.keys(Participants);
/* Colours, from the dataviz reference palette. */
const COLORS = {
  surface: "#fcfcfb", // page and ocean
  text: "#0b0b0b",
  textSecondary: "#52514e",
  noData: "#e3e3e0", // countries with no AI data, including ones that didn't take part in PISA.
  border: "#e1e0d9",
  selection: "#7425BB", // the selected country, on the map and in the scatter plot
};

/* Places Plotly's world map doesn't draw: too small at its default resolution,
or (Kosovo) not on its map at all. We show these as dots instead.
Positions are the label points (LABEL_Y, LABEL_X) from Natural Earth's 1:50m
Admin 0 countries, version 5.1.1: https://www.naturalearthdata.com */
const DOT_POSITIONS: {
  [iso3: string]: {
    lat: number;
    lon: number;
  };
} = {
  HKG: { lat: 22.448829, lon: 114.097769 },
  MAC: { lat: 22.129735, lon: 113.556038 },
  SGP: { lat: 1.366587, lon: 103.816925 },
  MLT: { lat: 35.892886, lon: 14.433005 },
  XKX: { lat: 42.593587, lon: 20.860719 },
};

//Lat lon for all countries for the zoom in effect when country is clicked
// const COUNTRY_CENTROIDS: Record<string, { lat: number; lon: number }> = {
//   AFG: { lat: 33.93911, lon: 67.709953 },
//   ALB: { lat: 41.153332, lon: 20.168331 },
//   DZA: { lat: 28.033886, lon: 1.659626 },
//   ARG: { lat: -38.416097, lon: -63.616672 },
//   AUS: { lat: -25.274398, lon: 133.775136 },
//   AUT: { lat: 47.516231, lon: 14.550072 },
//   BEL: { lat: 50.503887, lon: 4.469936 },
//   BRA: { lat: -14.235004, lon: -51.92528 },
//   CAN: { lat: 56.130366, lon: -106.346771 },
//   CHL: { lat: -35.675147, lon: -71.542969 },
//   CHN: { lat: 35.86166, lon: 104.195397 },
//   COL: { lat: 4.570868, lon: -74.297333 },
//   HRV: { lat: 45.1, lon: 15.2 },
//   CZE: { lat: 49.817492, lon: 15.472962 },
//   DNK: { lat: 56.26392, lon: 9.501785 },
//   EGY: { lat: 26.820553, lon: 30.802498 },
//   EST: { lat: 58.595272, lon: 25.013607 },
//   FIN: { lat: 61.92411, lon: 25.748151 },
//   FRA: { lat: 46.227638, lon: 2.213749 },
//   DEU: { lat: 51.165691, lon: 10.451526 },
//   GRC: { lat: 39.074208, lon: 21.824312 },
//   HUN: { lat: 47.162494, lon: 19.503304 },
//   IND: { lat: 20.593684, lon: 78.96288 },
//   IDN: { lat: -0.789275, lon: 113.921327 },
//   IRL: { lat: 53.41291, lon: -8.24389 },
//   ISR: { lat: 31.046051, lon: 34.851612 },
//   ITA: { lat: 41.87194, lon: 12.56738 },
//   JPN: { lat: 36.204824, lon: 138.252924 },
//   JOR: { lat: 30.585164, lon: 36.238414 },
//   KAZ: { lat: 48.019573, lon: 66.923684 },
//   KOR: { lat: 35.907757, lon: 127.766922 },
//   LVA: { lat: 56.879635, lon: 24.603189 },
//   LTU: { lat: 55.169438, lon: 23.881275 },
//   LUX: { lat: 49.815273, lon: 6.129583 },
//   MYS: { lat: 4.210484, lon: 101.975766 },
//   MEX: { lat: 23.634501, lon: -102.552784 },
//   MAR: { lat: 31.791702, lon: -7.09262 },
//   NLD: { lat: 52.132633, lon: 5.291266 },
//   NZL: { lat: -40.900557, lon: 174.885971 },
//   NOR: { lat: 60.472024, lon: 8.468946 },
//   POL: { lat: 51.919438, lon: 19.145136 },
//   PRT: { lat: 39.399872, lon: -8.224454 },
//   ROU: { lat: 45.943161, lon: 24.96676 },
//   SAU: { lat: 23.885942, lon: 45.079162 },
//   SRB: { lat: 44.016521, lon: 21.005859 },
//   SVK: { lat: 48.669026, lon: 19.699024 },
//   SVN: { lat: 46.151241, lon: 14.995463 },
//   ESP: { lat: 40.463667, lon: -3.74922 },
//   SWE: { lat: 60.128161, lon: 18.643501 },
//   CHE: { lat: 46.818188, lon: 8.227512 },
//   THA: { lat: 15.870032, lon: 100.992541 },
//   TUR: { lat: 38.963745, lon: 35.243322 },
//   UKR: { lat: 48.379433, lon: 31.16558 },
//   GBR: { lat: 55.378051, lon: -3.435973 },
//   USA: { lat: 37.09024, lon: -95.712891 },
//   URY: { lat: -32.522779, lon: -55.765835 },
//   UZB: { lat: 41.377491, lon: 64.585262 },
//   VNM: { lat: 14.058324, lon: 108.277199 },
//   HKG: { lat: 22.448829, lon: 114.097769 },
//   MAC: { lat: 22.129735, lon: 113.556038 },
//   SGP: { lat: 1.366587, lon: 103.816925 },
//   MLT: { lat: 35.892886, lon: 14.433005 },
//   XKX: { lat: 42.593587, lon: 20.860719 },
//   KEN: { lat: -0.023559, lon: 37.906193 },
//   ISL: { lat: 64.963051, lon: -19.020835 },
//   CRI: { lat: 9.748917, lon: -83.753428 },
//   BLR: { lat: 53.709807, lon: 27.953389 },
//   BOL: { lat: -16.290154, lon: -63.588653 },
//   BIH: { lat: 43.915886, lon: 17.679076 },
//   BGR: { lat: 42.733883, lon: 25.48583 },
//   DOM: { lat: 18.735693, lon: -70.162651 },
//   GTM: { lat: 15.783471, lon: -90.230759 },
//   MDA: { lat: 47.411631, lon: 28.369885 },
//   MNE: { lat: 42.708678, lon: 19.37439 },
//   MKD: { lat: 41.608635, lon: 21.745275 },
//   PAN: { lat: 8.537981, lon: -80.782127 },
//   PER: { lat: -9.189967, lon: -75.015152 },
//   PHL: { lat: 12.879721, lon: 121.774017 },
//   QAT: { lat: 25.354826, lon: 51.183884 },
//   ARE: { lat: 23.424076, lon: 53.847818 },
//   TWN: { lat: 23.69781, lon: 120.960515 },
// };

// ISO3 codes of all participants WITH AI use data
// !=/== instead of !==/=== is intentional
const withData = COUNTRY_CODES.filter(
  (iso3) => AIUseIndex[iso3]?.value != null,
);
// ISO3 codes of all participants WITHOUT AI use data
const withoutData = COUNTRY_CODES.filter(
  (iso3) => AIUseIndex[iso3]?.value == null,
);

const asShapes = withData.filter((code) => !(code in DOT_POSITIONS));
const asDots = withData.filter((code) => code in DOT_POSITIONS);

/* Make the scale symmetric around 0 and just wide enough for the most extreme country,
rounded up to the next 0.1 (e.g. Japan at -0.69 gives -0.7 to +0.7). */
const largestValue = Math.max(
  ...withData.map((code) => Math.abs(AIUseIndex[code]?.value ?? 0)),
);
const SCALE_LIMIT = Math.ceil(largestValue * 10) / 10;
const ticks = [-SCALE_LIMIT, 0, SCALE_LIMIT];

const HOVER_TEMPLATE = "%{hovertext}<extra></extra>";

const signed = (v: number) =>
  (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(2);

/* The text that shows when you hover over a country. */
function hoverText(code: string): string {
  const country = Participants[code];
  const aiusesch = AIUseIndex[code];
  if (!country || !aiusesch) return "";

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

const data: Data[] = [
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
      ticktext: ticks.map(signed),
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

//Find and return the selected country's coordinates
function getCountryCoordinates(iso3: string) {
  //for smaller places
  const dotPosition = DOT_POSITIONS[iso3];
  if (dotPosition) return dotPosition;

  const country = Countries.find((item) => item.cca3 === iso3);
  const lat = country?.latlng[0],
    lon = country?.latlng[1];
  //Return null if no country matches or fewer than two coordinates exist.
  if (!country || lat === undefined || lon === undefined) return null;

  //Return latitude and longitude from the coordinate array.
  return {
    lat,
    lon,
  };
}

// this function sorts countries for ranking
function rankCountries(key: IndicatorKey) {
  const estimates = Indicators[key].countries;

  return COUNTRY_CODES.flatMap((iso3) => {
    const score = estimates[iso3]?.value;
    if (typeof score !== "number" || !Number.isFinite(score)) return [];

    return [{ iso3, country: Participants[iso3]?.name ?? iso3, score }];
  }).sort((a, b) => b.score - a.score || a.country.localeCompare(b.country));
}

const rankedCountries = rankCountries("AIUSESCH");

const PANEL_INDICATORS: {
  key: IndicatorKey;
  label: string;
  digits: number;
  unit?: string;
  vsOecd: boolean;
}[] = [
  { key: "AIUSESCH", label: "AI use index", digits: 2, vsOecd: false },
  {
    key: "ASSESS_AI_OUTPUT",
    label: "Asked to assess AI output",
    digits: 1,
    unit: "%",
    vsOecd: true,
  },
  { key: "SCIENCE_SCORES", label: "Science", digits: 0, vsOecd: true },
  { key: "READING_SCORES", label: "Reading", digits: 0, vsOecd: true },
  { key: "MATHEMATICS_SCORES", label: "Mathematics", digits: 0, vsOecd: true },
  {
    key: "COMPUTATIONAL_PROBLEM_SOLVING_SCORES",
    label: "Computational problem-solving",
    digits: 0,
    vsOecd: true,
  },
];

function signedTo(v: number, digits: number) {
  const rounded = Number(v.toFixed(digits));
  return (
    (rounded > 0 ? "+" : rounded < 0 ? "−" : "") +
    Math.abs(rounded).toFixed(digits)
  );
}

const COVERAGE_NOTES: Record<string, string> = {
  "†": "Estimate covers 50–75% of the population.",
  "‡": "Estimate covers less than 50% of the population.",
};

export default function MapPage() {
  const [selectedCountry, setSelectedCountry] = useQueryState("country");

  const [view, setView] = useState(() => {
    const coordinates = selectedCountry
      ? getCountryCoordinates(selectedCountry)
      : null;

    return coordinates
      ? { ...coordinates, scale: 4 }
      : { lat: 0, lon: 0, scale: 1 };
  });

  const viewRef = useRef(view);
  const animationRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (animationRef.current !== null) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, []);

  //to smoothly zoom into the country that users selected
  function moveToCountry(target: typeof view) {
    if (animationRef.current !== null) {
      cancelAnimationFrame(animationRef.current);
    }

    const start = { ...viewRef.current };

    // Take the shortest route across the international date line.
    const lonDifference =
      ((((target.lon - start.lon + 180) % 360) + 360) % 360) - 180;

    const duration = window.matchMedia("(prefers-reduced-motion: reduce)")
      .matches
      ? 0
      : 1000;

    const startTime = performance.now();

    function animate(now: number) {
      const progress =
        duration === 0 ? 1 : Math.min((now - startTime) / duration, 1);

      // Ease in and out.
      const eased = progress * progress * (3 - 2 * progress);

      const next = {
        lat: start.lat + (target.lat - start.lat) * eased,
        lon: start.lon + lonDifference * eased,
        scale: start.scale + (target.scale - start.scale) * eased,
      };

      viewRef.current = next;
      setView(next);

      if (progress < 1) {
        animationRef.current = requestAnimationFrame(animate);
      } else {
        animationRef.current = null;
      }
    }

    animationRef.current = requestAnimationFrame(animate);
  }

  //Update the selected country and smoothly move and zoom the map to it.
  function handleSelectCountry(country: { country: string; iso3: string }) {
    setSelectedCountry(country.iso3);

    //find the coordinate of the country that users selected
    const coordinates = getCountryCoordinates(country.iso3);

    //if returned coordinates are found, the map smoolthy zooms in the country.
    if (coordinates) {
      moveToCountry({
        ...coordinates,
        scale: 4,
      });
    }
  }

  //for the filtering feature
  const [range, setRange] = useQueryStates({
    min: parseAsString.withDefault(""),
    max: parseAsString.withDefault(""),
  });

  //if min is greater than max, it is invalid
  const invalidRange =
    range.min !== "" &&
    range.max !== "" &&
    Number(range.min) > Number(range.max);

  //if still range is not invalid and either min or max is not empty, still active
  const filterActive = !invalidRange && (range.min !== "" || range.max !== "");

  //checks the filteirng
  function matchesRange(code: string) {
    if (!filterActive) return true;

    const value = AIUseIndex[code]?.value ?? null;
    if (value === null || !Number.isFinite(value)) return false;

    return (
      (range.min === "" || value >= Number(range.min)) &&
      (range.max === "" || value <= Number(range.max))
    );
  }

  //checking whether the country matches filtering
  const matchingShapes = filterActive ? asShapes.filter(matchesRange) : [];

  //for smaller countries
  const matchingDots = filterActive ? asDots.filter(matchesRange) : [];

  //to find the number of countries that match the filter
  const matchingCount = withData.filter(matchesRange).length;

  const filteredData: Data[] = [
    ...data,

    // soft golden color around the edge of matched country
    ...[
      //to make it looks light
      { width: 10, color: "rgba(255, 210, 110, 0.10)" },
      { width: 6, color: "rgba(255, 220, 140, 0.22)" },
      { width: 3, color: "rgba(255, 235, 180, 0.65)" },
      { width: 1.5, color: "#FFF4D6" },
    ].map(({ width, color }): Data => ({
      type: "choropleth",
      locationmode: "ISO-3",
      locations: matchingShapes,
      z: matchingShapes.map(() => 0),
      zmin: 0,
      zmax: 1,
      colorscale: [
        [0, "rgba(0,0,0,0)"],
        [1, "rgba(0,0,0,0)"],
      ],
      showscale: false,
      showlegend: false,
      marker: {
        line: { color, width },
      },
      hoverinfo: "skip",
    })),

    // Golden rings around matched smaller countries.
    {
      type: "scattergeo",
      mode: "markers",
      lat: matchingDots.map((entry) => DOT_POSITIONS[entry]?.lat ?? null),
      lon: matchingDots.map((entry) => DOT_POSITIONS[entry]?.lon ?? null),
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

  // Highlight the country selected on the map or through search with purple colored line.
  if (selectedCountry) {
    const iso3 = selectedCountry.toString();
    const dot = DOT_POSITIONS[iso3];
    const selectionColor = COLORS.selection;

    if (dot) {
      filteredData.push({
        type: "scattergeo",
        mode: "markers",
        lat: [dot.lat],
        lon: [dot.lon],
        marker: {
          size: 19,
          symbol: "circle-open",
          color: selectionColor,
          line: { width: 3 },
        },
        showlegend: false,
        hoverinfo: "skip",
      });
    } else {
      const purpleLayers = [
        { width: 10, color: "rgba(116, 37, 187, 0.16)" },
        { width: 6, color: "rgba(139, 62, 207, 0.34)" },
        { width: 3, color: "rgba(116, 37, 187, 0.85)" },
        { width: 1.5, color: "#E9C7FF" },
      ];

      for (const { width, color } of purpleLayers) {
        filteredData.push({
          type: "choropleth",
          locationmode: "ISO-3",
          locations: [iso3],
          z: [0],
          zmin: 0,
          zmax: 1,
          colorscale: [
            [0, "rgba(0,0,0,0)"],
            [1, "rgba(0,0,0,0)"],
          ],
          marker: { line: { color, width } },
          showscale: false,
          showlegend: false,
          hoverinfo: "skip",
        });
      }
    }
  }

  //it finds where this country is in the sorted list
  const selectedRankIndex = rankedCountries.findIndex(
    (row) => row.iso3 === selectedCountry,
  );

  //to find the countries whose values are closer to the selected country's index
  const [rankingKey, setRankingKey] = useState<IndicatorKey>("AIUSESCH");
  const ranking = useMemo(() => rankCountries(rankingKey), [rankingKey]);
  const rankingIndex = ranking.findIndex((row) => row.iso3 === selectedCountry);

  // showcase the countries below or above that country
  const rankingRows = (
    rankingIndex === -1
      ? ranking.slice(0, 5)
      : ranking.slice(Math.max(0, rankingIndex - 2), rankingIndex + 3)
  ).map((row) => ({
    ...row,
    rank: ranking.findIndex((entry) => entry.score === row.score) + 1,
  }));

  // for format
  function formatRankingValue(score: number) {
    if (rankingKey === "AIUSESCH") return signed(score);
    if (rankingKey === "AI_USE_WEEKLY" || rankingKey === "ASSESS_AI_OUTPUT") {
      return `${score.toFixed(1)}%`;
    }
    return score.toFixed(0);
  }

  const oecdScience = OECDScienceAverage;

  const comparisonPoints: {
    name: string;
    ai: number;
    science: number;
    color: string;
  }[] = [];

  if (oecdScience !== null) {
    comparisonPoints.push({
      name: "OECD average",
      ai: 0,
      science: oecdScience,
      color: "#68716d",
    });
  }

  if (selectedCountry) {
    const ai = AIUseIndex[selectedCountry]?.value;
    const science = ScienceScores[selectedCountry]?.value;

    if (ai != null && science != null) {
      comparisonPoints.push({
        name: Participants[selectedCountry]?.name ?? selectedCountry,
        ai,
        science,
        color: "#7425BB",
      });
    }
  }

  const [xKey, setXKey] = useState<IndicatorKey>("AIUSESCH");
  const [yKey, setYKey] = useState<IndicatorKey>("SCIENCE_SCORES");

  const joinedData = useMemo(
    () => joinedIndicatorKeys(xKey, yKey),
    [xKey, yKey],
  );
  const reg = useMemo(
    () => linearRegression(joinedData.map((d) => [d.x.value!, d.y.value!])),
    [joinedData],
  );
  const line = useMemo(() => linearRegressionLine(reg), [reg]);
  const minX = useMemo(
    () => Math.min(...joinedData.map((d) => d.x.value!)),
    [joinedData],
  );
  const maxX = useMemo(
    () => Math.max(...joinedData.map((d) => d.x.value!)),
    [joinedData],
  );

  const stats = useMemo(() => {
    const xs = joinedData.map((d) => d.x.value!);
    const ys = joinedData.map((d) => d.y.value!);
    const result = pcorrtest(xs, ys);
    const r = result.statistic;
    return { n: xs.length, r, r2: r * r, p: result.pValue };
  }, [joinedData]);

  const formatP = (p: number) => (p < 0.001 ? "< 0.001" : p.toFixed(3));

  const [show, setShow] = useState({
    line: true,
    equation: true,
    r: false,
    r2: true,
    p: true,
    n: false,
  });
  const toggle = (k: keyof typeof show) =>
    setShow((s) => ({ ...s, [k]: !s[k] }));

  const scatterData: Data[] = [
    {
      type: "scatter",
      mode: "markers",
      showlegend: false,
      x: joinedData.map((d) => d.x.value),
      y: joinedData.map((d) => d.y.value),
      customdata: joinedData.map((d) => d.iso3),
      error_y: {
        type: "data",
        array: joinedData.map((d) => d.y.se),
        visible: true,
        thickness: 1,
        color: "#b5b5b0",
      },
      text: joinedData.map((d) => d.country.name),
      hovertemplate:
        "<b>%{text}</b><br>" +
        Indicators[xKey].label +
        ": %{x:.2f}<br>" +
        Indicators[yKey].label +
        ": %{y:.2f}<extra></extra>",
      marker: { size: 6, color: "#d3a8e4", opacity: 0.8 },
    },
    ...(show.line
      ? [
          {
            type: "scatter" as const,
            mode: "lines" as const,
            showlegend: false,
            hoverinfo: "skip" as const,
            x: [minX, maxX],
            y: [line(minX), line(maxX)],
            line: { color: "black", dash: "dash" as const },
          },
        ]
      : []),
  ];

  const selectedPoint = joinedData.find((d) => d.iso3 === selectedCountry);
  if (selectedPoint) {
    scatterData.push({
      type: "scatter",
      mode: "markers",
      x: [selectedPoint.x.value],
      y: [selectedPoint.y.value],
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

  const selectedCoverageMarks: string[] = selectedCountry
    ? [
        ...new Set(
          PANEL_INDICATORS.flatMap(({ key }) => {
            const mark = Indicators[key].countries[selectedCountry]?.coverage;
            return mark ? [mark] : [];
          }),
        ),
      ]
    : [];

  return (
    <>
      <div className="page-header"></div>
      <div className="map-controls">
        <CountrySearch
          participants={Object.entries(Participants).map(([iso3, country]) => ({
            iso3,
            country: country.name,
          }))}
          onSelectCountry={handleSelectCountry}
        />
        <div className="filter-group">
          <ValueFilter
            range={range}
            onChange={setRange}
            invalid={invalidRange}
          />
          <p className="filter-summary" role="status">
            {invalidRange
              ? "Filter paused: fix the range to apply it."
              : filterActive
                ? `${matchingCount} of ${withData.length} countries with AI data match. Gray also includes countries with missing data.`
                : "Showing all countries."}
          </p>
        </div>
      </div>
      <div className="map-dashboard">
        <div className="map-column">
          <main className="map-wrapper">
            <Plot
              data={filteredData}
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
                  (typeof point?.customdata === "string"
                    ? point.customdata
                    : null);
                if (!iso3) return;
                const country = Participants[iso3]?.name ?? "";
                handleSelectCountry({ country, iso3 });
              }}
              onRelayout={(event) => {
                const lat = event["geo.center.lat"],
                  lon = event["geo.center.lon"],
                  scale = event["geo.projection.scale"];
                const newView = {
                  lat: typeof lat === "number" ? lat : viewRef.current.lat,
                  lon: typeof lon === "number" ? lon : viewRef.current.lon,
                  scale:
                    typeof scale === "number" ? scale : viewRef.current.scale,
                };
                viewRef.current = newView;
                setView(newView);
              }}
            />
          </main>
          {/*info panel for the selected country, shown below the map*/}
          {selectedCountry ? (
            <section
              className="country-panel"
              aria-label="Selected country details"
            >
              <button
                type="button"
                aria-label="Clear selected country"
                onClick={() => {
                  setSelectedCountry(null);
                  setView({ lat: 0, lon: 0, scale: 1 });
                }}
              >
                ✕
              </button>
              <h2>{Participants[selectedCountry]?.name ?? selectedCountry}</h2>
              <p className="country-panel__meta">
                {selectedRankIndex === -1
                  ? "Not ranked for AI use (no data)"
                  : `#${selectedRankIndex + 1} of ${rankedCountries.length} for AI use at school`}
              </p>

              <dl className="country-panel__values">
                {PANEL_INDICATORS.map(
                  ({ key, label, digits, unit = "", vsOecd }) => {
                    const estimate = Indicators[key].countries[selectedCountry];
                    const oecd = Indicators[key].oecd_average.value;
                    const value = estimate?.value ?? null;
                    const se = estimate?.se ?? null;

                    return (
                      <div key={key} className="country-panel__item">
                        <dt>{label}</dt>
                        {value === null ? (
                          <dd className="country-panel__value country-panel__value--missing">
                            No data
                          </dd>
                        ) : (
                          <>
                            <dd className="country-panel__value">
                              {key === "AIUSESCH"
                                ? signedTo(value, digits)
                                : value.toFixed(digits)}
                              {unit}
                              {estimate?.coverage && (
                                <sup>{estimate.coverage}</sup>
                              )}
                              {se !== null && (
                                <span className="country-panel__ci">
                                  {" "}
                                  ± {(1.96 * se).toFixed(digits)}
                                </span>
                              )}
                            </dd>
                            {vsOecd && oecd !== null && (
                              <dd className="country-panel__diff">
                                {signedTo(value - oecd, digits)} vs OECD avg
                              </dd>
                            )}
                          </>
                        )}
                      </div>
                    );
                  },
                )}
              </dl>

              {(selectedCoverageMarks.length > 0 ||
                Participants[selectedCountry]?.caution) && (
                <ul className="country-panel__notes">
                  {selectedCoverageMarks.map((mark) => (
                    <li key={mark}>
                      {mark} {COVERAGE_NOTES[mark]}
                    </li>
                  ))}
                  {Participants[selectedCountry]?.caution && (
                    <li>Caution: PISA sampling standards not met.</li>
                  )}
                </ul>
              )}
              <p className="country-panel__notes">
                ± is the 95% margin of error.
              </p>
            </section>
          ) : (
            <p className="country-panel country-panel--empty">
              Select a country on the map, in the search, or in the ranking to
              see its details.
            </p>
          )}
        </div>
        <aside className="ai-sidebar" aria-label="AI use statistics">
          <section aria-label="OECD and country comparison">
            <div className="stats-layout">
              <div className="axis-controls">
                <label className="axis-label">
                  X axis:
                  <select
                    value={xKey}
                    onChange={(e) => setXKey(e.target.value as IndicatorKey)}
                  >
                    {indicatorKeys.map((key) => (
                      <option key={key} value={key} disabled={key === yKey}>
                        {Indicators[key].label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="axis-label">
                  Y axis:
                  <select
                    value={yKey}
                    onChange={(e) => setYKey(e.target.value as IndicatorKey)}
                  >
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
                    config={{ displayModeBar: false }}
                    data={scatterData}
                    useResizeHandler
                    style={{ width: "100%", height: "100%" }}
                    layout={{
                      autosize: true,
                      margin: { t: 20, r: 20, b: 55, l: 55 },
                      xaxis: { title: { text: Indicators[xKey].label } },
                      yaxis: { title: { text: Indicators[yKey].label } },
                      font: {
                        family: "system-ui, sans-serif",
                        color: "#0b0b0b",
                      },
                    }}
                    onClick={(event: PlotMouseEvent) => {
                      if (!event?.points.length) return;
                      const point:
                        (PlotDatum & { location?: string }) | undefined =
                        event.points[0];

                      if (!point || typeof point.customdata !== "string")
                        return;
                      const iso3 = point.customdata;
                      const country = Participants[iso3]?.name;
                      if (!country) return;
                      handleSelectCountry({ country, iso3 });
                    }}
                  />
                </div>
                <aside className="stats-box">
                  <h3>Explore the data by toggling the options below</h3>
                  <fieldset>
                    <legend>Line of Best Fit</legend>
                    <label>
                      <input
                        type="checkbox"
                        checked={show.line}
                        onChange={() => toggle("line")}
                      />{" "}
                      Show Line
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={show.equation}
                        onChange={() => toggle("equation")}
                      />{" "}
                      Equation
                    </label>
                  </fieldset>
                  <fieldset>
                    <legend>Show Statistics</legend>
                    <label>
                      <input
                        type="checkbox"
                        checked={show.r2}
                        onChange={() => toggle("r2")}
                      />{" "}
                      R²
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={show.p}
                        onChange={() => toggle("p")}
                      />{" "}
                      p-value
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={show.r}
                        onChange={() => toggle("r")}
                      />{" "}
                      Correlation (r)
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={show.n}
                        onChange={() => toggle("n")}
                      />{" "}
                      Countries (n)
                    </label>
                  </fieldset>

                  <dl className="stats-values">
                    {show.equation && (
                      <>
                        <dt>Equation:</dt>
                        <dd>
                          y = {reg.m.toFixed(2)}x {reg.b >= 0 ? "+" : "−"}{" "}
                          {Math.abs(reg.b).toFixed(2)}
                        </dd>
                      </>
                    )}
                    {show.r2 && (
                      <>
                        <dt>R²:</dt>
                        <dd>{stats.r2.toFixed(3)}</dd>
                      </>
                    )}
                    {show.p && (
                      <>
                        <dt>p-value:</dt>
                        <dd>{formatP(stats.p)}</dd>
                      </>
                    )}
                    {show.r && (
                      <>
                        <dt>r:</dt>
                        <dd>{stats.r.toFixed(3)}</dd>
                      </>
                    )}
                    {show.n && (
                      <>
                        <dt>n:</dt>
                        <dd>{stats.n}</dd>
                      </>
                    )}
                  </dl>
                </aside>
              </div>
            </div>

            {oecdScience === null && <p>OECD science average unavailable.</p>}

            {/* <Plot
              data={[
                {
                  type: "scatter",
                  mode: "markers",
                  x: comparisonPoints.map((point) => point.ai),
                  y: comparisonPoints.map((point) => point.science),
                  text: comparisonPoints.map((point) => point.name),
                  marker: {
                    size: 12,
                    color: comparisonPoints.map((point) => point.color),
                  },
                  hovertemplate:
                    "%{text}<br>AI Use Index: %{x:.2f}<br>Science Score: %{y:.1f}<extra></extra>",
                },
              ]}
              layout={{
                autosize: true,
                height: 245,
                margin: { l: 55, r: 16, t: 10, b: 48 },
                xaxis: { title: { text: "AI Use Index" } },
                yaxis: { title: { text: "Science Score" } },
              }}
              config={{ responsive: true, displayModeBar: false }}
              useResizeHandler
              style={{ display: "block", width: "100%", height: 245 }}
            /> */}
          </section>

          <section className="aiUse-ranks" aria-label="Country rankings">
            <h3>Country rankings</h3>

            <label className="axis-label">
              Rank by
              <select
                value={rankingKey}
                onChange={(event) =>
                  setRankingKey(event.target.value as IndicatorKey)
                }
              >
                {indicatorKeys.map((key) => (
                  <option key={key} value={key}>
                    {Indicators[key].label}
                  </option>
                ))}
              </select>
            </label>

            {rankingRows.length === 0 ? (
              <p>No data available for this indicator.</p>
            ) : (
              <ul>
                {rankingRows.map((row) => (
                  <li key={row.iso3}>
                    <button
                      type="button"
                      className="aiUse-ranks__row"
                      aria-current={row.iso3 === selectedCountry}
                      onClick={() => handleSelectCountry(row)}
                    >
                      <span>#{row.rank}</span>
                      <span>{row.country}</span>
                      <strong>{formatRankingValue(row.score)}</strong>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}
