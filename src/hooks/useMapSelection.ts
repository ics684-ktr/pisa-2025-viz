import { parseAsString, parseAsStringLiteral, useQueryState } from "nuqs";
import { useMemo } from "react";
import { Breakdowns, Indicators, getEstimates, getGroups, type BreakdownKey, type Indicator } from "@/data";
import type { MapIndicator } from "@/lib/mapTraces";

// List of indicators available in the "map measure" dropdown
const MAP_INDICATORS = [
  "AIUSESCH",
  "USE_AI"
] as const satisfies readonly MapIndicator[];

// List of breakdowns available in the "breakdown" dropdown
const MAP_BREAKDOWNS = [
  "gender",
  "ses",
  "immigrant_background",
  "education_level",
  "programme",
  "school_ses",
  "school_location",
  "school_type",
] as const satisfies readonly BreakdownKey[];

const GROUP_SHORT_LABELS: Record<string, string> = {
  girls: "Girls",
  boys: "Boys",
  disadvantaged: "Disadvantaged",
  advantaged: "Advantaged",
  non_immigrant: "Non-immigrant",
  immigrant: "Immigrant",
  lower_secondary: "Lower secondary",
  upper_secondary: "Upper secondary",
  vocational: "Vocational",
  general: "General",
  average: "Average",
  rural: "Rural",
  town: "Town",
  city: "City",
  public: "Public",
  private: "Private",
};

export function useMapSelection() {
  const [selectedIndicator, setSelectedIndicator] = useQueryState(
    "indicator",
    parseAsStringLiteral(MAP_INDICATORS).withDefault("AIUSESCH")
  );
  const [selectedBreakdown, setSelectedBreakdown] = useQueryState(
    "breakdown",
    parseAsStringLiteral(MAP_BREAKDOWNS)
  )
  const [selectedBreakdownGroup, setSelectedBreakdownGroup] = useQueryState(
    "breakdown_group",
    parseAsString
  )

  const groups = getGroups(selectedIndicator, selectedBreakdown);
  const groupOptions = groups.map((group) => ({
    value: group.key,
    label: GROUP_SHORT_LABELS[group.key] ?? group.label,
  }));
  const activeGroup = groups.find((group) => group.key === selectedBreakdownGroup) ?? groups[0];

  const groupKey = activeGroup?.key ?? null;
  const breakdownLabel = selectedBreakdown ? Breakdowns[selectedIndicator]?.[selectedBreakdown].label : undefined;
  const groupLabel = groupOptions.find((option) => option.value === groupKey)?.label;

  // The currently selected indicator data, or its broken down data if a breakdown group is selected
  const activeEstimates = useMemo((): Indicator => {
    const estimates = getEstimates(selectedIndicator, selectedBreakdown, groupKey);
    const indicatorLabel = Indicators[selectedIndicator].label;
    const label = breakdownLabel && groupLabel
      ? `${indicatorLabel} (${breakdownLabel.toLowerCase()}: ${groupLabel.toLowerCase()})`
      : indicatorLabel;
    return { ...estimates, label };
  }, [selectedIndicator, selectedBreakdown, groupKey, breakdownLabel, groupLabel]);

  return {
    selectedIndicator,
    selectedBreakdown,
    groupOptions,
    activeGroup,
    activeEstimates,

    selectIndicator(value: string) {
      const indicator = MAP_INDICATORS.find(i => value === i);
      if (indicator) setSelectedIndicator(indicator);
    },

    selectBreakdown(value: string) {
      const breakdown = MAP_BREAKDOWNS.find(b => value === b) ?? null;
      setSelectedBreakdown(breakdown);
      setSelectedBreakdownGroup(null);
    },

    selectBreakdownGroup(value: string) {
      setSelectedBreakdownGroup(value);
    },
  };
}
