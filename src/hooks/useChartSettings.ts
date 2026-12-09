import { parseAsStringLiteral, useQueryState } from "nuqs";
import { INDICATOR_KEYS, isIndicatorKey, isOutcomeKey, OUTCOME_KEYS } from "@/data";

export function useChartSettings() {
  const [scatterX, setScatterX] = useQueryState(
    "scatter_x",
    parseAsStringLiteral(INDICATOR_KEYS).withDefault("AIUSESCH"),
  );
  const [scatterY, setScatterY] = useQueryState(
    "scatter_y",
    parseAsStringLiteral(INDICATOR_KEYS).withDefault("SCIENCE_SCORES"),
  );
  const [outcome, setOutcome] = useQueryState(
    "outcome",
    parseAsStringLiteral(OUTCOME_KEYS).withDefault("science"),
  );

  return {
    scatterX,
    scatterY,
    activeOutcome: outcome,

    selectX(value: string) {
      if (isIndicatorKey(value)) {
        setScatterX(value);
      }
    },
    selectY(value: string) {
      if (isIndicatorKey(value)) {
        setScatterY(value);
      }
    },
    selectOutcome(value: string) {
      if (isOutcomeKey(value)) {
        setOutcome(outcome);
      }
    },
  }
}
