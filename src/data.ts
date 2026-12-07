import PisaData from "@/pisa_data.json";

// Only valid ISO3 codes.
export type Iso3 = keyof typeof PisaData.PARTICIPANTS;

export function isIso3(code: string): code is Iso3 {
  return Object.hasOwn(PisaData.PARTICIPANTS, code);
}

export const ISO3_CODES = Object.keys(PisaData.PARTICIPANTS).filter(isIso3);

const COVERAGE_MARKS = ["†", "‡"] as const;
export type CoverageMark = (typeof COVERAGE_MARKS)[number];

export function isCoverageMark(mark: string): mark is CoverageMark {
  return COVERAGE_MARKS.some((m) => m === mark);
}
// Estimate.coverage is deliberately string not CoverageMark because it'd be too complicated.
// In the app, use isCoverageMark to coerce strings to CoverageMark when needed.
type Estimate = { value: number | null; se: number | null; coverage?: string };

// An indicator for all students, or for one group of a breakdown (e.g. girls).
export type Indicator = {
  label: string;
  source: { table: string; statlink: string };
  oecd_average: Estimate;
  countries: Partial<Record<Iso3, Estimate>>;
}

export type IndicatorKey = keyof typeof PisaData.INDICATORS;

export function isIndicatorKey(key: string): key is IndicatorKey {
  return Object.hasOwn(Indicators, key);
}

export const Indicators: Record<IndicatorKey, Indicator> = PisaData.INDICATORS;

export type BreakdownKey =
  "gender" |
  "ses" |
  "immigrant_background" |
  "education_level" |
  "programme" |
  "school_ses" |
  "school_location" |
  "school_type";
export type Breakdown = {
  label: string;
  groups: Record<string, Indicator>;
}
export const Breakdowns: Partial<Record<
  IndicatorKey, Record<BreakdownKey, Breakdown>
>> = PisaData.BREAKDOWNS;

// Returns the specific breakdown groups of an indicator given its breakdown.
// For example, getGroups("AIUSESCH", "ses") would return {
//   "disadvantaged": { ... },
//   "advantaged": { ... }
// }
// where ... is that group's indicator data. Returns undefined if there's
// no breakdown, or the indicator doesn't have that breakdown.
export function getGroups(indicator: IndicatorKey, breakdown: BreakdownKey | null): Breakdown["groups"] | undefined {
  return breakdown ? Breakdowns[indicator]?.[breakdown].groups : undefined;
}

// Returns an indicator, or if a breakdown and group are provided, the values from
// that indicator's breakdown.
// For example, getEstimates("USE_AI", "gender", "girls") returns the girls' estimates,
// and getEstimates("USE_AI", null, null) returns the whole USE_AI indicator. A group
// the breakdown doesn't have, like getEstimates("USE_AI", "gender", "rural"), just
// returns the whole indicator.
export function getEstimates(
  indicator: IndicatorKey,
  breakdown: BreakdownKey | null,
  group: string | null,
): Indicator {
  const groups = breakdown ? Breakdowns[indicator]?.[breakdown].groups : undefined;
  const chosen = group !== null ? groups?.[group] : undefined;
  return chosen ?? Indicators[indicator];
}

export const Participants: Record<Iso3, { name: string; caution: boolean }> = PisaData.PARTICIPANTS;
export const AIUseIndex = Indicators.AIUSESCH.countries;
export const UseAI = Indicators.USE_AI.countries;
export const ScienceScores = Indicators.SCIENCE_SCORES.countries;

export const OECDScienceAverage =
  Indicators.SCIENCE_SCORES.oecd_average.value;

// Participants with data in the provided indicator, ranked in descending order.
export function rankByIndicator(countries: Indicator["countries"]) {
  return ISO3_CODES.filter(
    (iso3) => countries[iso3]?.value != null,
  )
    .flatMap((iso3) => {
      const score = countries[iso3]?.value;
      if (typeof score !== "number" || !Number.isFinite(score)) return [];

      return [{ iso3, country: Participants[iso3].name, score }];
    })
    .sort((a, b) => b.score - a.score || a.country.localeCompare(b.country));
}
