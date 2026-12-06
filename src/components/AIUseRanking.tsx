import { rankedByAIUse, type Iso3 } from "@/data";
import { signed } from "@/lib/format";

type Props = {
  selectedCountry: Iso3 | null;
  onSelectCountry: (iso3: Iso3) => void;
};

export default function AIUseRanking({ selectedCountry, onSelectCountry }: Props) {
  //it finds where this country is in the sorted list
  const selectedRankIndex = rankedByAIUse.findIndex(
    (row) => row.iso3 === selectedCountry,
  );

  //to find the countries whose values are closer to the selected country's index
  const rows = (
    selectedRankIndex === -1
      ? rankedByAIUse.slice(0, 5)
      : rankedByAIUse.slice(
        Math.max(0, selectedRankIndex - 2),
        selectedRankIndex + 3
      )
  ).map((row) => ({
    ...row,
    rank: rankedByAIUse.findIndex((entry) => entry.score === row.score) + 1,
  }));

  if (rows.length === 0) return null;

  return (
    <section className="aiUse-ranks" aria-label="AI use ranks">
      <h3>AI Use ranking</h3>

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
              <strong>{signed(row.score)}</strong>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
