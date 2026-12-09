import { parseAsString, useQueryStates } from "nuqs";
import { useMemo } from "react";
import { ISO3_CODES, type Iso3 } from "@/data";

export function useValueFilter(
  estimates: Partial<Record<Iso3, { value: number | null }>>,
) {
  const [range, setRange] = useQueryStates({
    min: parseAsString.withDefault(""),
    max: parseAsString.withDefault(""),
  });
  const { min, max } = range;

  const values = Object.values(estimates)
    .map(e => e?.value)
    .filter((v) => v != null);

  const dataMin = values.length ? Math.min(...values) : -Infinity;
  const dataMax = values.length ? Math.max(...values) : Infinity;

  //if min is greater than max, it is invalid
  const invalid = min !== "" && max !== "" && Number(min) > Number(max);

  //if still range is not invalid and either min or max is not empty, still active
  const active = !invalid && (min !== "" || max !== "");

  const matchingCountries = useMemo(() => {
    if (!active) return [];
    return ISO3_CODES.filter((code) => {
      const value = estimates[code]?.value ?? null;
      if (value === null || !Number.isFinite(value)) return false;
      return (min === "" || value >= Number(min)) && (max === "" || value <= Number(max));
    });
  }, [estimates, active, min, max]);

  return {
    range,
    setRange,
    dataMin,
    dataMax,
    withDataCount: values.length, // how many countries have a value to filter
    invalid,
    active,
    matchingCountries
  };
}
