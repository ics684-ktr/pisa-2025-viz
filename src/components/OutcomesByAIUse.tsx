import { useMemo, useState } from "react";
import Plot from "react-plotly.js";
import type { Config, Data, Layout } from "plotly.js";
import { COLORS } from "@/lib/colors";
import { Participants, ByAIUseFrequency, AI_PURPOSES, FREQUENCIES, type OutcomeKey, type AIPurpose, type Iso3, type IndicatorKey } from "@/data";
import { useSelectedCountry } from "@/hooks/useSelectedCountry";
import { useMapSettings } from "@/hooks/useMapSettings";
import ButtonGroup from "@/components/ButtonGroup";
import ChartToggles from "@/components/ChartToggles";
import { useChartSettings } from "@/hooks/useChartSettings";
import { capitalize } from "@/lib/format";
import InfoTip from "@/components/InfoTip";

// Each outcome's chart title, its y axis's title, and how its values are written: decimal places and a unit.
const OUTCOMES: Record<OutcomeKey, { title: string; axisTitle: string; digits: number; unit: string }> = {
  science: { title: "Science scores", axisTitle: "Mean science score", digits: 0, unit: "" },
  help_seeking: { title: "Help-seeking index", axisTitle: "Help-seeking index", digits: 2, unit: "" },
  curiosity: { title: "Curiosity index", axisTitle: "Curiosity index", digits: 2, unit: "" },
  likes_learning: { title: "% who like learning new things", axisTitle: "% who agree", digits: 1, unit: "%" },
};

// Only science has values adjusted for socio-economic status.
function hasAdjusted(outcome: OutcomeKey): boolean {
  return AI_PURPOSES.every(purpose => ByAIUseFrequency[outcome].purposes[purpose].adjusted != null);
}

/* Each purpose's map indicator (when the map shows it, its line is highlighted) and its colour. The colours are
pinned because Plotly's defaults go by trace order, which changes when a line is highlighted; these are Plotly's
first four defaults. */
const PURPOSES: Record<AIPurpose, { indicator: IndicatorKey; color: string }> = {
  summarise: { indicator: "USE_AI_SUMMARISE", color: "#1f77b4" },
  research: { indicator: "USE_AI_RESEARCH", color: "#ff7f0e" },
  draft: { indicator: "USE_AI_DRAFT", color: "#2ca02c" },
  learn: { indicator: "USE_AI_LEARN", color: "#d62728" },
};

/* How a purpose's line is drawn. "normal" when no purpose is highlighted (the map shows something other than
one purpose); otherwise the map's purpose is "highlighted" and the other three are "dimmed": thinner, faded and
without error bars, so they stay readable as context but don't compete. */
type Emphasis = "normal" | "highlighted" | "dimmed";

const EMPHASIS_STYLES: Record<Emphasis, {
  lineWidth: number;
  markerSize: number;
  opacity: number;
  errorBarThickness: number | null; // null: no error bars
}> = {
  normal: { lineWidth: 2, markerSize: 8, opacity: 1, errorBarThickness: 1 },
  highlighted: { lineWidth: 3.5, markerSize: 11, opacity: 1, errorBarThickness: 1.5 },
  dimmed: { lineWidth: 1.5, markerSize: 6, opacity: 0.3, errorBarThickness: null },
};

type ChartSettings = {
  errorBars: boolean;
  adjusted: boolean; // science only: after accounting for socio-economic status
  oecd: boolean; // the OECD average's lines behind a selected country's
};

const DEFAULT_SETTINGS: ChartSettings = { errorBars: true, adjusted: false, oecd: false };

function placeName(country: Iso3 | null): string {
  return country ? Participants[country].name : "OECD average";
}

function formatValue(outcome: OutcomeKey, value: number | null): string {
  if (value == null) return "no data";
  const { digits, unit } = OUTCOMES[outcome];
  return value.toFixed(digits) + unit;
}

// One purpose's line: its value at each frequency for the country (or the OECD average), with error bars and hover.
function getOutcomeTrace(outcome: OutcomeKey, purpose: AIPurpose, emphasis: Emphasis, settings: ChartSettings, country: Iso3 | null): Data {
  const purposeData = ByAIUseFrequency[outcome].purposes[purpose];
  const byFrequency = (settings.adjusted && purposeData.adjusted) || purposeData.raw;
  const style = EMPHASIS_STYLES[emphasis];
  const { color } = PURPOSES[purpose];

  const points = FREQUENCIES.map(frequency => {
    const indicator = byFrequency[frequency];
    const estimate = country ? indicator.countries[country] : indicator.oecd_average;
    const value = estimate?.value ?? null;
    const margin = estimate?.se == null ? null : 1.96 * estimate.se; // the 95% margin of error

    const hover = [
      `<b>${purposeData.label}</b>`,
      indicator.label,
      `${placeName(country)}: ${formatValue(outcome, value)}${margin == null ? "" : ` ± ${margin.toFixed(OUTCOMES[outcome].digits)}`}`,
      // Compare with the OECD average, unless the chart is already showing it.
      ...(country ? [`OECD average: ${formatValue(outcome, indicator.oecd_average.value)}`] : []),
    ].join("<br>");

    return { value, margin, hover };
  });

  return {
    type: "scatter",
    name: capitalize(purpose),
    uid: purpose,
    legendgroup: purpose, // hiding a purpose in the legend also hides its OECD line
    legendrank: AI_PURPOSES.indexOf(purpose), // the legend keeps AI_PURPOSES' order, whatever order traces are drawn in
    x: [...FREQUENCIES], // a mutable copy: Plotly's types don't take readonly arrays
    y: points.map(p => p.value),
    hovertext: points.map(p => p.hover),
    hovertemplate: "%{hovertext}<extra></extra>",
    opacity: style.opacity,
    error_y: settings.errorBars && style.errorBarThickness != null ? {
      type: "data",
      array: points.map(p => p.margin),
      visible: true,
      thickness: style.errorBarThickness,
      width: 4,
    } : undefined,
    marker: {
      size: style.markerSize,
      color,
      line: { color: "#fff", width: 1.5 }, // a white ring separates the dots where lines cross
    },
    line: { width: style.lineWidth, color },
  };
}

/* One purpose's OECD average, drawn faded and dotted behind a selected country's line: the same colour, no error
bars, and no legend entry of its own (it shares its purpose's, so hiding the purpose hides it too). */
function getOECDTrace(outcome: OutcomeKey, purpose: AIPurpose, settings: ChartSettings): Data {
  const purposeData = ByAIUseFrequency[outcome].purposes[purpose];
  const byFrequency = (settings.adjusted && purposeData.adjusted) || purposeData.raw;
  const { color } = PURPOSES[purpose];

  return {
    type: "scatter",
    name: `${capitalize(purpose)} (OECD average)`,
    uid: `oecd-${purpose}`,
    legendgroup: purpose,
    showlegend: false,
    x: [...FREQUENCIES],
    y: FREQUENCIES.map(frequency => byFrequency[frequency].oecd_average.value),
    hovertext: FREQUENCIES.map(frequency =>
      [
        `<b>${purposeData.label}</b>`,
        byFrequency[frequency].label,
        `OECD average: ${formatValue(outcome, byFrequency[frequency].oecd_average.value)}`,
      ].join("<br>")),
    hovertemplate: "%{hovertext}<extra></extra>",
    opacity: 0.45,
    marker: { size: 5, color },
    line: { width: 1.5, color, dash: "dot" },
  };
}

const config: Config = { displayModeBar: false };

// The parts of the layout that don't change; the y axis's title and unit are added in the component.
const initialLayout: Layout = {
  autosize: true,
  margin: { t: 16, r: 16, b: 50, l: 56 },
  paper_bgcolor: "rgba(0,0,0,0)",
  plot_bgcolor: "#fff",
  font: { family: "system-ui, sans-serif", color: COLORS.text },
  hovermode: "closest",
  dragmode: false,
  xaxis: {
    tickvals: [...FREQUENCIES],
    ticktext: ["Never", "Yearly", "Monthly", "Weekly", "Daily"],
    range: [-0.4, 4.4],
    fixedrange: true,
    showgrid: false,
    title: { text: "AI use frequency" },
  },
  yaxis: {
    fixedrange: true,
    gridcolor: COLORS.border,
    automargin: true, // room for the title beside the tick labels, however wide they are
  },
  legend: {
    orientation: "h",
    yanchor: "bottom",
    y: 1,
  },
  uirevision: "outcomes",
};

type Props = {
  showToggles?: boolean
}

// Student outcomes (science, attitudes) by how often students use AI for each purpose.
export default function OutcomesByAIUse({ showToggles = true }: Props) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const { activeOutcome: outcome, selectOutcome } = useChartSettings();
  const { selectedCountry } = useSelectedCountry();
  const { activeIndicator } = useMapSettings();

  function updateSettings(changes: Partial<ChartSettings>) {
    setSettings(prev => ({ ...prev, ...changes }));
  }

  const data: Data[] = useMemo(() => {
    const highlighted = AI_PURPOSES.find(purpose => PURPOSES[purpose].indicator === activeIndicator);
    const emphasis = (purpose: AIPurpose): Emphasis =>
      !highlighted ? "normal" : purpose === highlighted ? "highlighted" : "dimmed";

    /* The OECD average's lines, when switched on and a country is selected (otherwise the chart already shows the
    OECD average). When the map highlights a purpose, only that purpose's: the other lines are dimmed context. */
    const oecdPurposes = settings.oecd && selectedCountry
      ? AI_PURPOSES.filter(purpose => !highlighted || purpose === highlighted)
      : [];

    // Plotly draws traces in order: the OECD lines go first, behind; the highlighted purpose goes last, on top.
    const drawOrder = [...AI_PURPOSES.filter(purpose => purpose !== highlighted), ...(highlighted ? [highlighted] : [])];
    return [
      ...oecdPurposes.map(purpose => getOECDTrace(outcome, purpose, settings)),
      ...drawOrder.map(purpose => getOutcomeTrace(outcome, purpose, emphasis(purpose), settings, selectedCountry)),
    ];
  }, [activeIndicator, outcome, settings, selectedCountry]);

  const adjusted = settings.adjusted && hasAdjusted(outcome);
  const layout: Layout = useMemo(() => {
    const { axisTitle, unit } = OUTCOMES[outcome];
    return {
      ...initialLayout,
      yaxis: {
        ...initialLayout.yaxis,
        title: { text: adjusted ? `${axisTitle} (SES-adjusted)` : axisTitle },
        ticksuffix: unit,
      },
    };
  }, [outcome, adjusted]);

  return (
    <section className="outcomes-chart" aria-label="Student outcomes by how often students use AI">
      <div className="chart-head">
        <h2 className="chart-title">{OUTCOMES[outcome].title} by how often students use AI</h2>
        <InfoTip label="this chart">
          This chart allows you to view the relationship between student outcomes with AI usage frequencies and purposes. Each dot represents the average for the group of students that use AI for the line's purpose on the x-axis' frequency.<br />
          The OECD only published AI use frequency and purpose data for some indicators, of which we have selected a few to show. The OECD only published scores adjusted for socio-economic status for science. See note 1 to Table I.B1.4.61 in PISA 2025 Results (Volume I) (OECD, 2026) for information about the adjustment.<br />
          Click a line in the legend to disable/enable it. Double click it to hide all other lines except for it.
        </InfoTip>
      </div>
      <p className="chart-place">{placeName(selectedCountry)}</p>
      <div className="outcomes-chart__controls">
        <label className="axis-label">
          Outcome:
          <select value={outcome} onChange={e => selectOutcome(e.target.value)}>
            <optgroup label="Mean scores">
              <option value="science">Science</option>
              <option disabled>Math</option>
              <option disabled>Reading</option>
              <option disabled>Computational problem-solving</option>
            </optgroup>
            <optgroup label="Student attitudes">
              <option value="help_seeking">Self-regulated help seeking</option>
              <option value="curiosity">Curiosity</option>
              <option value="likes_learning">% who like learning new things</option>
            </optgroup>
          </select>
        </label>
        {/* Only science has adjusted values, so this is disabled for the other outcomes. */}
        <div className="outcomes-chart__field">
          <ButtonGroup
            title="Show raw scores or scores adjusted for socio-ecoonmic status."
            label="Adjust for socio-economic status"
            options={[
              { value: "raw", label: "Raw" },
              { value: "adjusted", label: "SES-Adjusted" },
            ]}
            value={adjusted ? "adjusted" : "raw"}
            onChange={v => updateSettings({ adjusted: v === "adjusted" })}
            disabled={!hasAdjusted(outcome)}
          />
        </div>
      </div>
      <div className="outcomes-chart__plot">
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
            label: "OECD average (dotted)",
            checked: settings.oecd || !selectedCountry,
            onChange: oecd => updateSettings({ oecd }),
            disabled: !selectedCountry,
          },
        ]}
      />}
    </section>
  );
}
