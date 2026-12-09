import { parseAsString, parseAsStringLiteral, useQueryState } from "nuqs";
import { getEstimates, getGroups, BREAKDOWN_KEYS } from "@/data";
import type { MapIndicator } from "@/lib/mapTraces";
import { useValueFilter } from "@/hooks/useValueFilter";

// List of indicators available in the "map measure" dropdown
const MAP_INDICATORS = [
  "AIUSESCH",
  "USE_AI",
  "USE_AI_SUMMARISE",
  "USE_AI_RESEARCH",
  "USE_AI_DRAFT",
  "USE_AI_LEARN",
  "ASSESS_AI_OUTPUT",
  "SCIENCE_SCORES",
  "MATHEMATICS_SCORES",
  "READING_SCORES",
  "COMPUTATIONAL_PROBLEM_SOLVING_SCORES",
] as const satisfies readonly MapIndicator[];

/* Everything the controls above the map set: the measure, the breakdown and group, and the value
filter. They're kept in the URL. */
export function useMapSettings() {
  const [selectedIndicator, setSelectedIndicator] = useQueryState(
    "indicator",
    parseAsStringLiteral(MAP_INDICATORS).withDefault("AIUSESCH")
  );
  const [selectedBreakdown, setSelectedBreakdown] = useQueryState(
    "breakdown",
    parseAsStringLiteral(BREAKDOWN_KEYS)
  )
  const [selectedGroup, setSelectedGroup] = useQueryState(
    "group",
    parseAsString
  )

  // The breakdown's groups (empty when nothing is split), and the one shown: the chosen group,
  // or the breakdown's first group if none is chosen.
  const groups = getGroups(selectedIndicator, selectedBreakdown) ?? {};
  const groupKeys = Object.keys(groups);

  const activeBreakdown = groupKeys.length ? selectedBreakdown : null;
  const activeGroup = groupKeys.find((key) => key === selectedGroup) ?? groupKeys[0] ?? null;

  // What the map shows: the whole indicator, or one group of it. Objects from the JSON itself.
  const activeEstimates = getEstimates(selectedIndicator, selectedBreakdown, activeGroup);

  // Filters what's shown, so it follows the measure and group.
  const filter = useValueFilter(activeEstimates.countries);

  return {
    activeIndicator: selectedIndicator,
    activeBreakdown,
    activeGroup,
    activeEstimates,
    groups,
    filter,

    selectIndicator(value: string) {
      const indicator = MAP_INDICATORS.find(i => value === i);
      if (!indicator) return;

      setSelectedIndicator(indicator);
      // Reset the range when changing indicators for now. Better UX may come later.
      filter.setRange({
        min: "",
        max: "",
      })
    },

    selectBreakdown(value: string) {
      const breakdown = BREAKDOWN_KEYS.find(b => value === b) ?? null;
      setSelectedBreakdown(breakdown);
      setSelectedGroup(null);
    },

    selectGroup(value: string) {
      setSelectedGroup(value);
    },
  };
}
