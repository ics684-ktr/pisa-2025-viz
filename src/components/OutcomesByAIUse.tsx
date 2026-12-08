import { useMemo, useState } from "react";
import Plot from "react-plotly.js";
import type { Config, Data, Layout } from "plotly.js";
import { COLORS } from "@/lib/colors";
import { Participants, ByAIUseFrequency, AI_PURPOSES, FREQUENCIES, type Frequency, type OutcomeKey, type AIPurpose, type Iso3, type CoverageMark } from "@/data";
import { useSelectedCountry } from "@/hooks/useSelectedCountry";

const CHART_TITLES: Record<OutcomeKey, string> = {
  science: "Science scores",
  help_seeking: "Help-seeking index",
  curiosity: "Curiosity index",
  likes_learning: "% who like learning new things",
};

const COVERAGE_NOTES: Record<CoverageMark, string> = {
  "†": "Estimate covers 50–75% of the population.",
  "‡": "Estimate covers less than 50% of the population.",
};

const config: Partial<Config> = { displayModeBar: false };

const OUTCOME_KEYS = [
  "science", "help_seeking", "curiosity", "likes_learning"
] as const satisfies (keyof typeof ByAIUseFrequency)[];

const VALUE_FORMATS: Record<OutcomeKey, { digits: number; unit: string }> = {
  science: { digits: 0, unit: "" },
  help_seeking: { digits: 2, unit: "" },
  curiosity: { digits: 2, unit: "" },
  likes_learning: { digits: 1, unit: "%" },
};

function formatValue(outcome: OutcomeKey, value: number | null): string {
  if (value == null) return "no data";
  const { digits, unit } = VALUE_FORMATS[outcome];
  return value.toFixed(digits) + unit;
}

function hoverText(outcome: OutcomeKey, purpose: AIPurpose, frequency: Frequency, country?: Iso3): string {
  const byFrequency = ByAIUseFrequency[outcome].purposes[purpose].raw[frequency];
  const estimate = country ? byFrequency.countries[country] : byFrequency.oecd_average;
  const margin = estimate?.se == null ? "" : ` ± ${(1.96 * estimate.se).toFixed(VALUE_FORMATS[outcome].digits)}`;

  const lines = [
    `<b>${ByAIUseFrequency[outcome].purposes[purpose].label}</b>`,
    byFrequency.label,
    `${country ? Participants[country].name : "OECD average"}: ${formatValue(outcome, estimate?.value ?? null)}${margin}`,
  ];
  if (country) lines.push(`OECD average: ${formatValue(outcome, byFrequency.oecd_average.value)}`);
  return lines.join("<br>");
}

function getOutcomeTrace(
  purpose: AIPurpose,
  outcome: OutcomeKey,
  country?: Iso3
): Data {
  const raw = ByAIUseFrequency[outcome].purposes[purpose].raw;
  const joined = FREQUENCIES.map(frequency => {
    const estimate = country ? raw[frequency].countries[country] : raw[frequency].oecd_average
    return {
      x: frequency, // plotly complains if it gets a readonly array
      y: estimate?.value ?? null,
      yMargin: estimate?.se == null ? null : 1.96 * estimate.se,
      hover: hoverText(outcome, purpose, frequency, country),
    };
  });
  return {
    type: "scatter",
    name: purpose,
    x: joined.map(d => d.x),
    y: joined.map(d => d.y),
    hovertext: joined.map(d => d.hover),
    hovertemplate: "%{hovertext}<extra></extra>",
    error_y: {
      type: "data",
      array: joined.map(d => d.yMargin),
      visible: true,
      thickness: 0.75,
    },
    marker: {
      size: 8,
    },
    line: { width: 2 },
  };
}

const layout: Partial<Layout> = {
  autosize: true,
  margin: { t: 16, r: 16, b: 50, l: 56 },
  paper_bgcolor: "#fff",
  plot_bgcolor: "#fff",
  font: { family: "system-ui, sans-serif", color: COLORS.text },
  hovermode: "closest",
  dragmode: false,
  xaxis: {
    ticktext: ["Never", "Yearly", "Monthly", "Weekly", "Daily"],
    range: [-0.4, 4.4],
    fixedrange: true,
    showgrid: false,
    title: { text: "AI use frequency" },
  },
  yaxis: {
    fixedrange: true,
    gridcolor: COLORS.border,
  },
};

// Student outcomes (science, attitudes) by how often students use AI for each purpose.
export default function OutcomesByAIUse() {
  const [selectedOutcome, setSelectedOutcome] = useState<OutcomeKey>("science");
  const { selectedCountry } = useSelectedCountry();

  const data: Data[] = useMemo(() => {
    return AI_PURPOSES.map(purpose => getOutcomeTrace(
      purpose,
      selectedOutcome,
      selectedCountry ?? undefined
    ));
  }, [selectedCountry, selectedOutcome])

  const coverageMarks: CoverageMark[] = []; // TODO: the marks on the plotted estimates, each once

  function changeOutcome(v: string) {
    const outcome = OUTCOME_KEYS.find(o => v === o);
    if (outcome) setSelectedOutcome(outcome);
  }

  return (
    <section className="outcomes-chart" aria-label="Student outcomes by how often students use AI">
      <h2>{CHART_TITLES[selectedOutcome]} by how often students use AI ({selectedCountry ? Participants[selectedCountry].name : "OECD average"})</h2>
      <label className="axis-label">
        Outcome:
        <select value={selectedOutcome} onChange={e => changeOutcome(e.target.value)}>
          <optgroup label="Scores">
            <option value="science">Science</option>
            <option disabled>Mathematics</option>
            <option disabled>Reading</option>
            <option disabled>Computational problem-solving</option>
          </optgroup>
          <optgroup label="Attitudes">
            <option value="help_seeking">Self-regulated help seeking</option>
            <option value="curiosity">Curiosity</option>
            <option value="likes_learning">% who like learning new things</option>
          </optgroup>
        </select>
      </label>
      <div className="outcomes-chart__plot">
        <Plot
          data={data}
          layout={layout}
          config={config}
          useResizeHandler
          style={{ width: "100%", height: "100%" }}
        />
      </div>
      {coverageMarks.length > 0 && (
        <ul className="outcomes-chart__notes">
          {coverageMarks.map((mark) => (
            <li key={mark}>{mark} {COVERAGE_NOTES[mark]}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
