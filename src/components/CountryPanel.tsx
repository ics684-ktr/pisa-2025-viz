import { getEstimates, Indicators, isCoverageMark, OECD_MEMBERS, Participants, rankByIndicator, type CoverageMark, type IndicatorKey } from "@/data";
import { useMapSettings } from "@/hooks/useMapSettings";
import { useSelectedCountry } from "@/hooks/useSelectedCountry";
import { signed } from "@/lib/format";
import CountryWarning from "@/components/CountryWarning";

// What the rank line says the country is ranked for ("#3 of 85 for ..."). Every indicator needs
// one, since the rank follows the map's measure.
const RANK_TEXT: Record<IndicatorKey, string> = {
  AIUSESCH: "AI use at school",
  USE_AI: "share of students who use AI",
  USE_AI_SUMMARISE: "share of students who use AI to summarise texts",
  USE_AI_RESEARCH: "share of students who use AI to research a new topic",
  USE_AI_DRAFT: "share of students who use AI to draft writing assignments",
  USE_AI_LEARN: "share of students who use AI to help them learn",
  ASSESS_AI_OUTPUT: "share of students who assessed AI",
  SCIENCE_SCORES: "science scores",
  READING_SCORES: "reading scores",
  MATHEMATICS_SCORES: "math scores",
  COMPUTATIONAL_PROBLEM_SOLVING_SCORES: "computational problem-solving scores",
};

type PanelIndicator = {
  key: IndicatorKey;
  label: string;
  digits: number;
  unit?: string;
  vsOecd: boolean;
};

// The indicators shown as boxes in the panel, a chosen few in themed rows.
const PANEL_ROWS: { title: string; indicators: PanelIndicator[] }[] = [
  {
    title: "AI use for schoolwork",
    indicators: [
      { key: "AIUSESCH", label: "AI use index", digits: 2, vsOecd: false },
      { key: "USE_AI", label: "Use AI", digits: 1, unit: "%", vsOecd: true },
    ],
  },
  {
    title: "Asked to assess AI",
    indicators: [
      { key: "ASSESS_AI_OUTPUT", label: "Asked to assess AI output", digits: 1, unit: "%", vsOecd: true },
    ],
  },
  {
    title: "Mean scores",
    indicators: [
      { key: "SCIENCE_SCORES", label: "Science", digits: 0, vsOecd: true },
      { key: "READING_SCORES", label: "Reading", digits: 0, vsOecd: true },
      { key: "MATHEMATICS_SCORES", label: "Mathematics", digits: 0, vsOecd: true },
      { key: "COMPUTATIONAL_PROBLEM_SOLVING_SCORES", label: "Computational problem-solving", digits: 0, vsOecd: true },
    ],
  },
];

const COVERAGE_NOTES: Record<CoverageMark, string> = {
  "†": "This estimate covers 50–75% of the population.",
  "‡": "This estimate covers less than 50% of the population.",
};

// Info panel for the selected country, or the OECD average when no country is selected. It follows
// the map's measure and group.
export default function CountryPanel() {
  const { selectedCountry: iso3, clearCountry } = useSelectedCountry();
  const { activeIndicator, activeBreakdown, activeGroup, activeEstimates } = useMapSettings();

  const participant = iso3 ? Participants[iso3] : null;
  const rankedCountries = rankByIndicator(activeEstimates.countries);
  const rankIndex = iso3 ? rankedCountries.findIndex((row) => row.iso3 === iso3) : -1;

  const coverageMarks = iso3
    ? [
      ...new Set(
        PANEL_ROWS.flatMap((row) => row.indicators).flatMap(({ key }) => {
          const mark = getEstimates(key, activeBreakdown, activeGroup).countries[iso3]?.coverage;
          return mark && isCoverageMark(mark) ? [mark] : [];
        }),
      ),
    ]
    : [];

  function renderBox({ key, label, digits, unit = "", vsOecd }: PanelIndicator) {
    const estimates = getEstimates(key, activeBreakdown, activeGroup);
    const estimate = iso3 ? estimates.countries[iso3] : estimates.oecd_average;
    const oecd = Indicators[key].oecd_average.value;
    const value = estimate?.value ?? null;
    const se = estimate?.se ?? null;
    const coverage = iso3 ? estimates.countries[iso3]?.coverage : undefined;

    return (
      <div key={key} className={`panel-box ${key === activeIndicator ? "is-active" : ""}`}>
        <dt>{label}</dt>
        {value === null ? (
          <dd className="panel-box__value is-missing">No data</dd>
        ) : (
          <>
            <dd className="panel-box__value">
              {key === "AIUSESCH" ? signed(value, digits) : value.toFixed(digits)}
              {unit}
              {coverage && <sup>{coverage}</sup>}
              {se !== null && (
                <span className="panel-box__ci"> ± {(1.96 * se).toFixed(digits)}</span>
              )}
            </dd>
            {iso3 && vsOecd && (
              <dd className="panel-box__diff">
                {signed(value - oecd, digits)} vs OECD avg
              </dd>
            )}
          </>
        )}
      </div>
    );
  }

  return (
    <section className="country-panel" aria-label="Selected country details">
      <div className="country-panel__head">
        <div className="country-panel__title">
          <h2>{participant ? participant.name : "OECD average"}</h2>
          {/* A small "OECD" or "Partner" chip after a country's name. */}
          {iso3 && (OECD_MEMBERS.some((code) => code === iso3)
            ? <span className="country-panel__chip" title="One of the 38 OECD member countries">OECD</span>
            : <span className="country-panel__chip" title="A partner country or economy, not an OECD member">Partner</span>)}
        </div>
        {iso3 && (
          <button type="button" className="country-panel__clear" aria-label="Clear selected country" onClick={clearCountry}>
            Clear country
          </button>
        )}
      </div>
      <p className="country-panel__meta">
        {!iso3
          ? "Select a country on the map, in the search, or in the ranking to see its details."
          : rankIndex === -1
            ? "Not ranked (no data)"
            : `#${rankIndex + 1} of ${rankedCountries.length} for ${RANK_TEXT[activeIndicator]}`}
      </p>
      <CountryWarning />

      {PANEL_ROWS.map((row) => (
        <div key={row.title} className="panel-row">
          <h3 className="panel-row__title">{row.title}</h3>
          <dl className="panel-row__boxes">{row.indicators.map(renderBox)}</dl>
        </div>
      ))}

      <ul className="country-panel__notes">
        {coverageMarks.map((mark) => (
          <li key={mark}>{mark} {COVERAGE_NOTES[mark]}</li>
        ))}
        <li>± is the 95% margin of error.</li>
      </ul>
    </section>
  );
}
