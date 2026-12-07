import { Participants, rankByIndicator } from "@/data";
import { useMapSettings } from "@/hooks/useMapSettings";
import { useSelectedCountry } from "@/hooks/useSelectedCountry";
import { formatMapValue, getHoverDescription } from "@/lib/mapTraces";

/* The countries ranked by what the map shows (the measure, or one group of it), highest first.
Shows the top five, or the selected country with the two above and below it. */
export default function CountryRanking() {
  const { selectedIndicator, activeBreakdown, activeGroup, activeEstimates } = useMapSettings();
  const { selectedCountry, selectCountry } = useSelectedCountry();
  const ranked = rankByIndicator(activeEstimates.countries);

  //it finds where this country is in the sorted list
  const selectedRankIndex = ranked.findIndex(
    (row) => row.iso3 === selectedCountry,
  );

  //to find the countries whose values are closer to the selected country's index
  const rows = (
    selectedRankIndex === -1
      ? ranked.slice(0, 5)
      : ranked.slice(
        Math.max(0, selectedRankIndex - 2),
        selectedRankIndex + 3
      )
  ).map((row) => ({
    ...row,
    rank: ranked.findIndex((entry) => entry.score === row.score) + 1,
  }));

  if (rows.length === 0) return null;

  return (
    <section className="aiUse-ranks" aria-label="Country ranking">
      <h3>Ranking</h3>
      <p>{getHoverDescription(selectedIndicator, activeBreakdown, activeGroup)}, highest first ({ranked.length} countries)</p>
      {selectedCountry && selectedRankIndex === -1 && (
        <p>{Participants[selectedCountry].name} has no data for this.</p>
      )}

      <ul>
        {rows.map((row) => (
          <li key={row.iso3}>
            <button
              type="button"
              className="aiUse-ranks__row"
              aria-current={row.iso3 === selectedCountry ? "true" : undefined}
              onClick={() => selectCountry(row.iso3)}
            >
              <span>#{row.rank}</span>
              <span>{row.country}</span>
              <strong>{formatMapValue(selectedIndicator, row.score)}</strong>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
