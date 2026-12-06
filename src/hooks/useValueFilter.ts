import { parseAsString, useQueryStates } from "nuqs";
import { useMemo } from "react";

export function useValueFilter(
  estimates: Record<string, { value: number | null }>,
) {
  const [range, setRange] = useQueryStates({
    min: parseAsString.withDefault(""),
    max: parseAsString.withDefault(""),
  });
  const { min, max } = range;

  //if min is greater than max, it is invalid
  const invalid = min !== "" && max !== "" && Number(min) > Number(max);

  //if still range is not invalid and either min or max is not empty, still active
  const active = !invalid && (min !== "" || max !== "");

  const matchingCountries = useMemo(() => {
    if (!active) return [];
    return Object.keys(estimates).filter((code) => {
      const value = estimates[code]?.value ?? null;
      if (value === null || !Number.isFinite(value)) return false;
      return (min === "" || value >= Number(min)) && (max === "" || value <= Number(max));
    });
  }, [estimates, active, min, max]);

  return { range, setRange, invalid, active, matchingCountries };
}
