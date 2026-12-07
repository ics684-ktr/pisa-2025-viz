import PisaData from "@/pisa_data.json";

// Only valid ISO3 codes.
export type Iso3 = keyof typeof PisaData.PARTICIPANTS;

export function isIso3(code: string): code is Iso3 {
  return Object.hasOwn(PisaData.PARTICIPANTS, code);
}

export const ISO3_CODES = Object.keys(PisaData.PARTICIPANTS).filter(isIso3);

type Estimate = { value: number | null; se: number | null; coverage?: string };

export type Indicator = {
    label: string;
    source: {table: string; statlink: string};
    oecd_average: Estimate;
    countries: Partial<Record<Iso3, Estimate>>;
}

export type IndicatorKey = keyof typeof PisaData.INDICATORS;

export function isIndicatorKey(key: string): key is IndicatorKey {
  return Object.hasOwn(Indicators, key);
}

export const Indicators: Record<IndicatorKey, Indicator> = PisaData.INDICATORS;

export const Participants: Record<Iso3, { name: string; caution: boolean }> = PisaData.PARTICIPANTS;
export const AIUseIndex = Indicators.AIUSESCH.countries;
export const ScienceScores = Indicators.SCIENCE_SCORES.countries;

export const OECDScienceAverage =
  Indicators.SCIENCE_SCORES.oecd_average.value;

// ISO3 codes of all participants WITH AI use data
// !=/== instead of !==/=== is intentional
export const withAIUseData = ISO3_CODES.filter(
  (iso3) => AIUseIndex[iso3]?.value != null,
);
// ISO3 codes of all participants WITHOUT AI use data
export const withoutAIUseData = ISO3_CODES.filter(
  (iso3) => AIUseIndex[iso3]?.value == null,
);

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

// Participants with AI data, sorted by AI use index (highest first, ties by name)
export const rankedByAIUse = withAIUseData
  .flatMap((iso3) => {
    const score = AIUseIndex[iso3]?.value;
    if (typeof score !== "number" || !Number.isFinite(score)) return [];

    return [{ iso3, country: Participants[iso3].name, score }];
  })
  .sort((a, b) => b.score - a.score || a.country.localeCompare(b.country));
