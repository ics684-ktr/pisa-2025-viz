import PisaData from "@/pisa_data.json";

type Estimate = { value: number | null; se: number | null; coverage?: string };

export type Indicator = {
    label: string;
    source: {table: string; statlink: string};
    oecd_average: Estimate;
    countries: Record<string, Estimate>;
}

export type IndicatorKey = keyof typeof PisaData.INDICATORS;

export const Indicators = PisaData.INDICATORS as Record<IndicatorKey, Indicator>;

export const Participants: Record<string, { name: string; caution: boolean }> = PisaData.PARTICIPANTS;
export const AIUseIndex = Indicators.AIUSESCH.countries;
export const ScienceScores = Indicators.SCIENCE_SCORES.countries;

export const OECDScienceAverage =
  Indicators.SCIENCE_SCORES.oecd_average.value;

// ISO3 codes of all participants WITH AI use data
// !=/== instead of !==/=== is intentional
export const withAIUseData = Object.keys(Participants).filter(
  (iso3) => AIUseIndex[iso3]?.value != null,
);
// ISO3 codes of all participants WITHOUT AI use data
export const withoutAIUseData = Object.keys(Participants).filter(
  (iso3) => AIUseIndex[iso3]?.value == null,
);

// Participants with AI data, sorted by AI use index (highest first, ties by name)
export const rankedByAIUse = withAIUseData
  .flatMap((iso3) => {
    const score = AIUseIndex[iso3]?.value;
    if (typeof score !== "number" || !Number.isFinite(score)) return [];

    return [{ iso3, country: Participants[iso3]?.name ?? iso3, score }];
  })
  .sort((a, b) => b.score - a.score || a.country.localeCompare(b.country));
