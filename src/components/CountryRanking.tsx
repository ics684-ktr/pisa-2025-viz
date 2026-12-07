import { getEstimates, Participants, rankByIndicator, type BreakdownKey, type Iso3 } from "@/data";
import { formatMapValue, getHoverDescription, type MapIndicator } from "@/lib/mapTraces";

type Props = {
  selectedCountry: Iso3 | null;
  selectedIndicator: MapIndicator;
  selectedBreakdown?: BreakdownKey;
  selectedGroup?: string;
  onSelectCountry: (iso3: Iso3) => void;
};

/* The countries ranked by what the map shows (the measure, or one group of it), highest first.
Shows the top five, or the selected country with the two above and below it. */
export default function CountryRanking({
  selectedCountry,
  selectedIndicator,
  selectedBreakdown,
  selectedGroup,
  onSelectCountry
}: Props) {
  const breakdown = selectedBreakdown ?? null;
  const group = selectedGroup ?? null;
  const ranked = rankByIndicator(getEstimates(selectedIndicator, breakdown, group).countries);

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
      <p>{getHoverDescription(selectedIndicator, breakdown, group)}, highest first ({ranked.length} countries)</p>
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
              onClick={() => onSelectCountry(row.iso3)}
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
