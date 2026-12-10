import { useEffect, useRef } from "react";
import { Participants, rankByIndicator } from "@/data";
import { useMapSettings } from "@/hooks/useMapSettings";
import { useSelectedCountry } from "@/hooks/useSelectedCountry";
import { formatMapValue, getHoverDescription } from "@/lib/mapTraces";

/* Every country ranked by what the map shows (the measure, or one group of it), highest first, in a
scrolling list that keeps the selected country in view. */
export default function CountryRanking() {
  const { activeIndicator, activeBreakdown, activeGroup, activeEstimates, filter } = useMapSettings();
  const { selectedCountry, selectCountry } = useSelectedCountry();
  const ranked = rankByIndicator(activeEstimates.countries);
  const listRef = useRef<HTMLOListElement>(null);

  // The bars run from the lowest value (or 0, if every value is positive) to the highest.
  const scores = ranked.map((row) => row.score);
  const barMin = Math.min(0, ...scores);
  const barMax = Math.max(...scores);

  // Scroll the list (not the page) so the selected country is in the middle.
  useEffect(() => {
    const list = listRef.current;
    const row = list?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!list || !row) return;
    list.scrollTo({ top: row.offsetTop - list.clientHeight / 2 + row.clientHeight / 2, behavior: "smooth" });
  }, [selectedCountry, activeIndicator, activeBreakdown, activeGroup]);

  if (ranked.length === 0) return null;

  return (
    <section className="aiUse-ranks" aria-label="Country ranking">
      <h3>Ranking</h3>
      <p>{getHoverDescription(activeIndicator, activeBreakdown, activeGroup)}, highest first ({ranked.length} countries)</p>
      {selectedCountry && !ranked.some((row) => row.iso3 === selectedCountry) && (
        <p>{Participants[selectedCountry].name} has no data for this.</p>
      )}

      <ol ref={listRef} className="aiUse-ranks__list">
        {ranked.map((row) => {
          // Ties share a rank.
          const rank = ranked.findIndex((entry) => entry.score === row.score) + 1;
          // Countries outside the value filter are faded.
          const filteredOut = filter.active && !filter.matchingCountries.includes(row.iso3);
          return (
            <li key={row.iso3}>
              <button
                type="button"
                className={filteredOut ? "aiUse-ranks__row is-dimmed" : "aiUse-ranks__row"}
                aria-current={row.iso3 === selectedCountry ? "true" : undefined}
                onClick={() => selectCountry(row.iso3)}
                title={row.iso3}
              >
                <span className="aiUse-ranks__rank">#{rank}</span>
                <span className="aiUse-ranks__name">{row.country}</span>
                <span className="aiUse-ranks__bar" aria-hidden="true">
                  <span style={{ width: `${((row.score - barMin) / (barMax - barMin || 1)) * 100}%` }} />
                </span>
                <strong>{formatMapValue(activeIndicator, row.score)}</strong>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
