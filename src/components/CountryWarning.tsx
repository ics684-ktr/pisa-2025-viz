import { Participants, QUESTIONNAIRE_CAUTION, REGIONS_ONLY } from "@/data";
import { useSelectedCountry } from "@/hooks/useSelectedCountry";

/* A yellow box in the country panel, under the rank line, that warns about the selected country's data: only some regions
took part, PISA's sampling standards weren't met, or its questionnaire results have a coverage
issue. Missing data isn't a reason: the map's hover and the panel already say "No data". */
export default function CountryWarning() {
  const { selectedCountry: iso3 } = useSelectedCountry();
  if (!iso3) return null;

  const lines: string[] = [];
  const regionsOnly = REGIONS_ONLY[iso3];
  if (regionsOnly) lines.push(regionsOnly);
  if (Participants[iso3].caution) lines.push("Caution: PISA sampling standards not met.");
  if (QUESTIONNAIRE_CAUTION.some((code) => code === iso3)) {
    lines.push("Questionnaire results, including AI use, have a coverage issue.");
  }
  if (lines.length === 0) return null;

  return (
    <section className="country-warning" role="note" aria-label="About this country's data">
      <h3><span aria-hidden="true">⚠</span> About this data</h3>
      <ul>
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </section>
  );
}
