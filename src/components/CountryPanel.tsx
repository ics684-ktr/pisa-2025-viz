import { getEstimates, Indicators, isCoverageMark, Participants, rankByIndicator, type CoverageMark, type IndicatorKey } from "@/data";
import { useMapSettings } from "@/hooks/useMapSettings";
import { useSelectedCountry } from "@/hooks/useSelectedCountry";
import { signed } from "@/lib/format";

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
  COMPUTATIONAL_PROBLEM_SOLVING_SCORES: "computational problem solving scores",
};

// The indicators shown as boxes in the panel, a chosen few rather than all of them.
const PANEL_INDICATORS: {
  key: IndicatorKey;
  label: string;
  digits: number;
  unit?: string;
  vsOecd: boolean;
}[] = [
    { key: "AIUSESCH", label: "AI use index", digits: 2, vsOecd: false },
    { key: "USE_AI", label: "Use AI", digits: 1, unit: "%", vsOecd: true },
    { key: "ASSESS_AI_OUTPUT", label: "Asked to assess AI output", digits: 1, unit: "%", vsOecd: true },
    { key: "SCIENCE_SCORES", label: "Science", digits: 0, vsOecd: true },
    { key: "READING_SCORES", label: "Reading", digits: 0, vsOecd: true },
    { key: "MATHEMATICS_SCORES", label: "Mathematics", digits: 0, vsOecd: true },
    { key: "COMPUTATIONAL_PROBLEM_SOLVING_SCORES", label: "Computational problem-solving", digits: 0, vsOecd: true },
  ];

const COVERAGE_NOTES: Record<CoverageMark, string> = {
  "†": "Estimate covers 50–75% of the population.",
  "‡": "Estimate covers less than 50% of the population.",
};

//info panel for the selected country, shown below the map. It follows the map's measure and group.
export default function CountryPanel() {
  const { selectedCountry: iso3, clearCountry } = useSelectedCountry();
  const { selectedIndicator, activeBreakdown, activeGroup, activeEstimates } = useMapSettings();

  if (!iso3) {
    return (
      <p className="country-panel country-panel--empty">
        Select a country on the map, in the search, or in the ranking to see its details.
      </p>
    );
  }

  const participant = Participants[iso3];
  const rankedCountries = rankByIndicator(activeEstimates.countries);
  const rankIndex = rankedCountries.findIndex((row) => row.iso3 === iso3);

  const coverageMarks = [
    ...new Set(
      PANEL_INDICATORS.flatMap(({ key }) => {
        const mark = getEstimates(key, activeBreakdown, activeGroup).countries[iso3]?.coverage;
        return mark && isCoverageMark(mark) ? [mark] : [];
      }),
    ),
  ];

  return (
    <section className="country-panel" aria-label="Selected country details">
      <button type="button" aria-label="Clear selected country" onClick={clearCountry}>
        ✕
      </button>
      <h2>{participant.name}</h2>
      <p className="country-panel__meta">
        {rankIndex === -1
          ? "Not ranked (no data)"
          : `#${rankIndex + 1} of ${rankedCountries.length} for ${RANK_TEXT[selectedIndicator]}`}
      </p>

      <dl className="country-panel__values">
        {PANEL_INDICATORS.map(({ key, label, digits, unit = "", vsOecd }) => {
          const estimate = getEstimates(key, activeBreakdown, activeGroup).countries[iso3];
          const oecd = Indicators[key].oecd_average.value;
          const value = estimate?.value ?? null;
          const se = estimate?.se ?? null;

          return (
            <div key={key} className="country-panel__item">
              <dt>{label}</dt>
              {value === null ? (
                <dd className="country-panel__value country-panel__value--missing">No data</dd>
              ) : (
                <>
                  <dd className="country-panel__value">
                    {key === "AIUSESCH" ? signed(value, digits) : value.toFixed(digits)}
                    {unit}
                    {estimate?.coverage && <sup>{estimate.coverage}</sup>}
                    {se !== null && (
                      <span className="country-panel__ci"> ± {(1.96 * se).toFixed(digits)}</span>
                    )}
                  </dd>
                  {vsOecd && oecd !== null && (
                    <dd className="country-panel__diff">
                      {signed(value - oecd, digits)} vs OECD avg
                    </dd>
                  )}
                </>
              )}
            </div>
          );
        })}
      </dl>

      {(coverageMarks.length > 0 || participant.caution) && (
        <ul className="country-panel__notes">
          {coverageMarks.map((mark) => (
            <li key={mark}>{mark} {COVERAGE_NOTES[mark]}</li>
          ))}
          {participant.caution && <li>Caution: PISA sampling standards not met.</li>}
        </ul>
      )}
      <p className="country-panel__notes">± is the 95% margin of error.</p>
    </section>
  );
}
