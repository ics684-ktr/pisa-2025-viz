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
// The OECD average is always published in the tables we use, so it's never null.
type Average = { value: number; se: number };

// An indicator for all students, or for one group of a breakdown (e.g. girls).
export type Indicator = {
  label: string;
  source: { table: string; statlink: string };
  oecd_average: Average;
  countries: Partial<Record<Iso3, Estimate>>;
}

export type IndicatorKey = keyof typeof PisaData.INDICATORS;

export function isIndicatorKey(key: string): key is IndicatorKey {
  return Object.hasOwn(PisaData.INDICATORS, key);
}

// This one unfortunately needs to be calculated at runtime since indicators are updated frequently.
export const INDICATOR_KEYS = Object.keys(PisaData.INDICATORS).filter(isIndicatorKey);

export const BREAKDOWN_KEYS = [
  "gender",
  "ses",
  "immigrant_background",
  "education_level",
  "programme",
  "school_ses",
  "school_location",
  "school_type"
] as const;
export type BreakdownKey = (typeof BREAKDOWN_KEYS)[number];
export type Breakdown = {
  label: string;
  groups: Record<string, Indicator>;
}

// A student outcome (e.g. science) by how often students use AI for each purpose.
export type OutcomeKey = keyof typeof PisaData.BY_AI_USE_FREQUENCY;

export function isOutcomeKey(key: string): key is OutcomeKey {
  return Object.hasOwn(PisaData.BY_AI_USE_FREQUENCY, key);
}

export const OUTCOME_KEYS = Object.keys(PisaData.BY_AI_USE_FREQUENCY).filter(isOutcomeKey);

export const PERCENT_INDICATORS = [
  "USE_AI", "USE_AI_SUMMARISE", "USE_AI_RESEARCH", "USE_AI_DRAFT", "USE_AI_LEARN", "ASSESS_AI_OUTPUT",
] as const satisfies readonly IndicatorKey[];
export const SCORE_INDICATORS = [
  "SCIENCE_SCORES", "READING_SCORES", "MATHEMATICS_SCORES", "COMPUTATIONAL_PROBLEM_SOLVING_SCORES",
] as const satisfies readonly IndicatorKey[];
export type ScoreIndicator = (typeof SCORE_INDICATORS)[number];

// In the order charts show them: purposes as in the questionnaire, frequencies least to most often.
export const AI_PURPOSES = ["summarise", "research", "draft", "learn"] as const;
export type AIPurpose = (typeof AI_PURPOSES)[number];
export const FREQUENCIES = ["never", "yearly", "monthly", "weekly", "daily"] as const;
export type Frequency = (typeof FREQUENCIES)[number];

type ByFrequency = Record<Frequency, Indicator>;
export type Outcome = {
  label: string;
  purposes: Record<AIPurpose, {
    label: string;
    raw: ByFrequency;
    adjusted?: ByFrequency; // after accounting for socio-economic status; science only
  }>;
}

type PisaDataFile = {
  PARTICIPANTS: Record<Iso3, { name: string; caution: boolean }>;
  INDICATORS: Record<IndicatorKey, Indicator>;
  BREAKDOWNS: Partial<Record<IndicatorKey, Record<BreakdownKey, Breakdown>>>;
  BY_AI_USE_FREQUENCY: Record<OutcomeKey, Outcome>;
}
const Data: PisaDataFile = PisaData;

export const Participants = Data.PARTICIPANTS;
export const Indicators = Data.INDICATORS;
export const Breakdowns = Data.BREAKDOWNS;
export const ByAIUseFrequency = Data.BY_AI_USE_FREQUENCY;

// Participants where only some regions of the country took part, for the country warning box.
export const REGIONS_ONLY: Partial<Record<Iso3, string>> = {
  CHN: "Only Beijing, Shanghai, Jiangsu and Zhejiang took part from mainland China.",
  TJK: "Only the capital, Dushanbe, took part, not all of Tajikistan.",
  IRQ: "Only public schools in the Kurdistan Region took part, not all of Iraq.",
  UKR: "Only 17 of Ukraine's 27 regions took part.",
};

// Participants whose questionnaire results OECD reports "below the line" because of a coverage
// issue (Reader's Guide, PISA 2025 Results Volume I). Every AI measure comes from the questionnaire.
export const QUESTIONNAIRE_CAUTION: readonly Iso3[] = ["ALB", "USA"];

// The 38 OECD member countries; every other participant is a partner. Checked against the data: their plain
// mean reproduces the JSON's OECD averages.
// In the order and with the names of the OECD's list (oecd.org/en/about/members-partners.html).
export const OECD_MEMBERS: readonly Iso3[] = [
  "AUS", // Australia
  "AUT", // Austria
  "BEL", // Belgium
  "CAN", // Canada
  "CHL", // Chile
  "COL", // Colombia
  "CRI", // Costa Rica
  "CZE", // Czechia
  "DNK", // Denmark
  "EST", // Estonia
  "FIN", // Finland
  "FRA", // France
  "DEU", // Germany
  "GRC", // Greece
  "HUN", // Hungary
  "ISL", // Iceland
  "IRL", // Ireland
  "ISR", // Israel
  "ITA", // Italy
  "JPN", // Japan
  "KOR", // Korea
  "LVA", // Latvia
  "LTU", // Lithuania
  "LUX", // Luxembourg
  "MEX", // Mexico
  "NLD", // Netherlands
  "NZL", // New Zealand
  "NOR", // Norway
  "POL", // Poland
  "PRT", // Portugal
  "SVK", // Slovak Republic
  "SVN", // Slovenia
  "ESP", // Spain
  "SWE", // Sweden
  "CHE", // Switzerland
  "TUR", // Türkiye
  "GBR", // United Kingdom
  "USA", // United States
];



/* ------ DATA FUNCTIONS  ------ */
// Helpers to retrieve the data when importing and reading from the json file is tedious.

// Returns an indicator, or if a breakdown and group are provided, the values from
// that indicator's breakdown.
// For example, getEstimates("USE_AI", "gender", "girls") returns the girls' estimates,
// and getEstimates("USE_AI", null, null) returns the whole USE_AI indicator.
// If the desired indicator doesn't have the desired breakdown and group,
// the base indicator will be returned.
export function getEstimates(
  indicator: IndicatorKey,
  breakdown: BreakdownKey | null,
  group: string | null,
): Indicator {
  const groups = breakdown ? Breakdowns[indicator]?.[breakdown].groups : undefined;
  const chosen = group !== null ? groups?.[group] : undefined;
  return chosen ?? Indicators[indicator];
}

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
