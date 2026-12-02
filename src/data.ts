import PisaData from "@/pisa_data.json";

type Estimate = { value: number | null; se: number | null; coverage?: string };

type AIUseEntries = {
    [iso3: string]: Estimate;
};

type ScienceScoreEntries = {
    [iso3: string]: Estimate;
};

export const Participants: Record<string, { name: string; caution: boolean }> = PisaData.PARTICIPANTS;
const Indicators = PisaData.INDICATORS;

export const AIUseIndex: AIUseEntries = Indicators.AIUSESCH.countries;
export const ScienceScores: ScienceScoreEntries = Indicators.SCIENCE_SCORES.countries;

export const OECDScienceAverage =
  Indicators.SCIENCE_SCORES.oecd_average.value;