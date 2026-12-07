import { getEstimates, Indicators, isCoverageMark, Participants, rankByIndicator, type BreakdownKey, type CoverageMark, type IndicatorKey, type Iso3 } from "@/data";
import { signed } from "@/lib/format";

const PANEL_INDICATORS: {
  key: IndicatorKey;
  rankText: string;
  label: string;
  digits: number;
  unit?: string;
  vsOecd: boolean;
}[] = [
    { key: "AIUSESCH", rankText: "AI use at school", label: "AI use index", digits: 2, vsOecd: false },
    { key: "USE_AI", rankText: "share of students who use AI", label: "Use AI", digits: 1, unit: "%", vsOecd: true },
    { key: "ASSESS_AI_OUTPUT", rankText: "share of students who assessed AI", label: "Asked to assess AI output", digits: 1, unit: "%", vsOecd: true },
    { key: "SCIENCE_SCORES", rankText: "science scores", label: "Science", digits: 0, vsOecd: true },
    { key: "READING_SCORES", rankText: "reading scores", label: "Reading", digits: 0, vsOecd: true },
    { key: "MATHEMATICS_SCORES", rankText: "math scores", label: "Mathematics", digits: 0, vsOecd: true },
    { key: "COMPUTATIONAL_PROBLEM_SOLVING_SCORES", rankText: "computational problem solving scores", label: "Computational problem-solving", digits: 0, vsOecd: true },
  ];

const COVERAGE_NOTES: Record<CoverageMark, string> = {
  "†": "Estimate covers 50–75% of the population.",
  "‡": "Estimate covers less than 50% of the population.",
};

type Props = {
  iso3: Iso3 | null;
  selectedIndicator: IndicatorKey;
  selectedBreakdown?: BreakdownKey;
  selectedGroup?: string;
  onClear: () => void;
};

//info panel for the selected country, shown below the map
export default function CountryPanel({
  iso3,
  selectedIndicator,
  selectedBreakdown,
  selectedGroup,
  onClear
}: Props) {
  if (!iso3) {
    return (
      <p className="country-panel country-panel--empty">
        Select a country on the map, in the search, or in the ranking to see its details.
      </p>
    );
  }

  const participant = Participants[iso3];
  const rankedCountries = rankByIndicator(getEstimates(
    selectedIndicator,
    selectedBreakdown ?? null,
    selectedGroup ?? null,
  ).countries)
  const rankIndex = rankedCountries.findIndex((row) => row.iso3 === iso3);

  const panelIndicator = PANEL_INDICATORS.find(({ key }) => key === selectedIndicator);

  const coverageMarks = [
    ...new Set(
      PANEL_INDICATORS.flatMap(({ key }) => {
        const mark = getEstimates(
          key,
          selectedBreakdown ?? null,
          selectedGroup ?? null
        ).countries[iso3]?.coverage;
        return mark && isCoverageMark(mark) ? [mark] : [];
      }),
    ),
  ];

  return (
    <section className="country-panel" aria-label="Selected country details">
      <button type="button" aria-label="Clear selected country" onClick={onClear}>
        ✕
      </button>
      <h2>{participant.name}</h2>
      <p className="country-panel__meta">
        {rankIndex === -1
          ? "Not ranked (no data)"
          : `#${rankIndex + 1} of ${rankedCountries.length} for ${panelIndicator?.rankText}`}
      </p>

      <dl className="country-panel__values">
        {PANEL_INDICATORS.map(({ key, label, digits, unit = "", vsOecd }) => {
          const estimate = getEstimates(
            key,
            selectedBreakdown ?? null,
            selectedGroup ?? null
          ).countries[iso3];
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
