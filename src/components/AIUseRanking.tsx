import { useMemo, useState } from "react";
import { Indicators, isIndicatorKey, rankByIndicator, type IndicatorKey, type Iso3 } from "@/data";
import { signed } from "@/lib/format";

const INDICATOR_KEYS = Object.keys(Indicators).filter(isIndicatorKey);

// How a value is shown in the ranking: the index signed, percentages to one decimal, scores whole.
function formatRankingValue(key: IndicatorKey, score: number) {
  if (key === "AIUSESCH") return signed(score);
  if (key === "AI_USE_WEEKLY" || key === "ASSESS_AI_OUTPUT") {
    return `${score.toFixed(1)}%`;
  }
  return score.toFixed(0);
}

type Props = {
  selectedCountry: Iso3 | null;
  onSelectCountry: (iso3: Iso3) => void;
};

export default function AIUseRanking({ selectedCountry, onSelectCountry }: Props) {
  const [rankingKey, setRankingKey] = useState<IndicatorKey>("AIUSESCH");
  const ranking = useMemo(() => rankByIndicator(Indicators[rankingKey].countries), [rankingKey]);

  //it finds where this country is in the sorted list
  const selectedRankIndex = ranking.findIndex(
    (row) => row.iso3 === selectedCountry,
  );

  //to find the countries whose values are closer to the selected country's index
  const rows = (
    selectedRankIndex === -1
      ? ranking.slice(0, 5)
      : ranking.slice(
        Math.max(0, selectedRankIndex - 2),
        selectedRankIndex + 3
      )
  ).map((row) => ({
    ...row,
    rank: ranking.findIndex((entry) => entry.score === row.score) + 1,
  }));

  return (
    <section className="aiUse-ranks" aria-label="Country rankings">
      <h3>Country rankings</h3>

      <label className="axis-label">
        Rank by
        <select
          value={rankingKey}
          onChange={(event) => {
            if (isIndicatorKey(event.target.value)) setRankingKey(event.target.value);
          }}
        >
          {INDICATOR_KEYS.map((key) => (
            <option key={key} value={key}>
              {Indicators[key].label}
            </option>
          ))}
        </select>
      </label>

      {rows.length === 0 ? (
        <p>No data available for this indicator.</p>
      ) : (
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
                <strong>{formatRankingValue(rankingKey, row.score)}</strong>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
