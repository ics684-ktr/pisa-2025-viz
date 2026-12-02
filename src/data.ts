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