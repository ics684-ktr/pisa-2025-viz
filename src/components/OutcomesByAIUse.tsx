import { useMemo, useState } from "react";
import Plot from "react-plotly.js";
import type { Config, Data, Layout } from "plotly.js";
import { COLORS } from "@/lib/colors";
import { ByAIUseFrequency, AI_PURPOSES, FREQUENCIES, type OutcomeKey, type AIPurpose } from "@/data";

const config: Partial<Config> = { displayModeBar: false };

const OUTCOME_KEYS = [
  "science", "help_seeking", "curiosity", "likes_learning"
] as const satisfies (keyof typeof ByAIUseFrequency)[];

function getOutcomeTrace(purpose: AIPurpose, outcome: OutcomeKey): Data {
  return {
    type: "scatter",
    name: purpose,
    x: FREQUENCIES.map(f => f), // plotly complains if it gets a readonly array
    y: FREQUENCIES.flatMap(frequency =>
      ByAIUseFrequency[outcome].purposes[purpose].raw[frequency].oecd_average.value ?? []
    ),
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
    tickvals: [0, 1, 2, 3, 4],
    ticktext: ["Never", "Yearly", "Monthly", "Weekly", "Daily"],
    range: [-0.4, 4.4],
    fixedrange: true,
    showgrid: false,
    title: { text: "How often students use AI for this" },
  },
  yaxis: {
    fixedrange: true,
    gridcolor: COLORS.border,
  },
};

// Student outcomes (science, attitudes) by how often students use AI for each purpose.
export default function OutcomesByAIUse() {
  const [outcome, setOutcome] = useState<OutcomeKey>("science");

  const data: Data[] = useMemo(() => {
    return AI_PURPOSES.map(purpose => getOutcomeTrace(purpose, outcome))
  }, [outcome])

  function changeOutcome(v: string) {
    const outcome = OUTCOME_KEYS.find(o => v === o);
    if (outcome) setOutcome(outcome);
  }

  return (
    <section className="outcomes-chart" aria-label="Student outcomes by how often students use AI">
      <h2>Student outcomes by how often students use AI (OECD Average)</h2>
      <label className="axis-label">
        Outcome:
        <select value={outcome} onChange={e => changeOutcome(e.target.value)}>
          <optgroup label="Scores">
            <option value="science">Science</option>
            <option disabled>Mathematics</option>
            <option disabled>Reading</option>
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
    </section>
  );
}
