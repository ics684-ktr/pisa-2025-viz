/* To run this script:
- download the spreadsheets listed in scripts/data/README.md
- put them in scripts/data
- run `npm run build:data`
*/

import XLSX from "xlsx"

/* load 'fs' for readFile and writeFile support */
import * as fs from "node:fs"
import path from "node:path"
XLSX.set_fs(fs)

const DATA_DIR = "scripts/data"
const OUTPUT_FILE = "src/pisa_data.json"

type Row = Record<string, unknown>      // one spreadsheet row, keyed by column letter
type CountryRows = {                    // each participant's row, keyed by iso3
  [iso3: string]: Row,
}
type Indicator = {
  label: string,                        // what the site calls it
  oecd_average: object | null,          // null if the sheet has no OECD average
  countries: {
    [iso3: string]: object,
  },
}
type Breakdown = {
  label: string,                        // what the "Split by" dropdown calls it
  groups: {
    [group: string]: Indicator,         // each group has the same shape as an indicator
  },
}
type Sheet = {
  sheet_name: string,
  parse: (rows: Row[]) => {
    indicators?: {
      [indicator: string]: Indicator,
    },
    breakdowns?: {                      // attached to the indicator with the same key
      [indicator: string]: {
        [breakdown: string]: Breakdown,
      },
    },
  },
}
type Spreadsheet = {
  file: string,
  sheets: Sheet[],
}

/* PISA 2025 Results (Volume I), Annex B1, Chapter 4 tables */
const CHAPTER_4: Spreadsheet = {
  file: "xmra2f.xlsx",
  sheets: [
    {
      sheet_name: "Table I.B1.4.53",
      parse: rows => {
        const average_row = findRow(rows, "OECD average")
        const country_rows = findCountryRows(rows)

        const learn_weekly = (row: Row) => {
          const weekly = num(row.BJ)
          const daily = num(row.BM)
          return {
            value: weekly === null || daily === null ? null : weekly + daily,
            se: null,
            coverage: flag(row.BL),
          }
        }

        return {
          indicators: {
            /* OECD's index of AI usage levels (AIUSESCH: students' AI use at school). */
            AIUSESCH: {
              label: "Index of students' AI use for schoolwork",
              oecd_average: readEstimate(average_row, "B"),     // country mean
              countries: mapRows(country_rows, row => readEstimate(row, "B")),
            },
            AI_USE_WEEKLY: {
              label: "Students using AI at least weekly to help them learn (%)",
              oecd_average: learn_weekly(average_row),
              countries: mapRows(country_rows, learn_weekly),
            },
          },
        }
      },
    },

    {
      sheet_name: "Table I.B1.4.54",
      parse: rows => ({
        breakdowns: {
          AIUSESCH: studentBreakdowns(rows, readEstimate, {
            gender: { girls: "B", boys: "E" },
            ses: { disadvantaged: "K", advantaged: "N" },
            immigrant_background: { non_immigrant: "T", immigrant: "W" },
            education_level: { lower_secondary: "AC", upper_secondary: "AF" },
            programme: { vocational: "AL", general: "AO" },
            school_ses: { disadvantaged: "AU", average: "AX", advantaged: "BA" },
            school_location: { rural: "BG", town: "BJ", city: "BM" },
            school_type: { public: "BS", private: "BV" },
          }),
        },
      }),
    },

    {
      sheet_name: "Table I.B1.4.55",
      parse: rows => {
        const average_row = findRow(rows, "OECD average")
        const country_rows = findCountryRows(rows)

        // reverse the "never use" percentages to get percent who do use
        // reversing the percentage doesn't affect the standard error
        const use_ai = (row: Row, column: string) => {
          const { value, se, coverage } = readEstimate(row, column)
          return {
            value: value === null ? null : 100 - value,
            se,
            coverage
          }
        }

        return {
          indicators: {
            USE_AI: {
              label: "Percent of students who use AI for schoolwork",
              oecd_average: use_ai(average_row, "B"),     // all students
              countries: mapRows(country_rows, row => use_ai(row, "B")),
            },
          },
          breakdowns: {
            USE_AI: studentBreakdowns(rows, use_ai, {
              gender: { girls: "E", boys: "H" },
              ses: { disadvantaged: "N", advantaged: "Q" },
              immigrant_background: { non_immigrant: "W", immigrant: "Z" },
              education_level: { lower_secondary: "AF", upper_secondary: "AI" },
              programme: { vocational: "AO", general: "AR" },
              school_ses: { disadvantaged: "AX", average: "BA", advantaged: "BD" },
              school_location: { rural: "BJ", town: "BM", city: "BP" },
              school_type: { public: "BV", private: "BY" },
            }),
          },
        }
      },
    },

    {
      sheet_name: "Table I.B1.4.68",
      parse: rows => {
        const average_row = findRow(rows, "OECD average")
        const country_rows = findCountryRows(rows)

        return {
          indicators: {
            /* ST436Q16DA: % of students who "assess the quality of information generated by AI
            chatbots" in their school lessons "sometimes" or more often. */
            ASSESS_AI_OUTPUT: {
              label: "% tasked in lessons to assess AI output",
              oecd_average: readEstimate(average_row, "B"),     // % of students
              countries: mapRows(country_rows, row => readEstimate(row, "B")),
            },
          },
        }
      },
    },
  ],
}

/* PISA 2025 Results (Volume I), Annex B1, Chapter 2 tables */
const CHAPTER_2: Spreadsheet = {
  file: "mrq53f.xlsx",
  sheets: [
    {
      sheet_name: "Table I.B1.2a.1",
      parse: rows => {
        const average_row = findRow(rows, "OECD average")
        const country_rows = findCountryRows(rows)

        /* A country's average science score */
        const science = (row: Row) => ({
          value: num(row.B),        // country mean
          se: num(row.C),           // its standard error
        })

        return {
          indicators: {
            SCIENCE_SCORES: {
              label: "Mean score in science",
              oecd_average: science(average_row),
              countries: mapRows(country_rows, science),
            },
          },
        }
      },
    },
    {
      sheet_name: "Table I.B1.2a.2",
      parse: rows => {
        const average_row = findRow(rows, "OECD average")
        const country_rows = findCountryRows(rows)

        /* A country's average reading score */
        const reading = (row: Row) => ({
          value: num(row.B),        // country mean
          se: num(row.C),           // its standard error
        })

        return {
          indicators: {
            READING_SCORES: {
              label: "Mean score in reading",
              oecd_average: reading(average_row),
              countries: mapRows(country_rows, reading),
            },
          },
        }
      }
    },
    {
      sheet_name: "Table I.B1.2a.3",
      parse: rows => {
        const average_row = findRow(rows, "OECD average")
        const country_rows = findCountryRows(rows)

        /* A country's average math score */
        const mathematics = (row: Row) => ({
          value: num(row.B),        // country mean
          se: num(row.C),           // its standard error
        })

        return {
          indicators: {
            MATHEMATICS_SCORES: {
              label: "Mean score in mathematics",
              oecd_average: mathematics(average_row),
              countries: mapRows(country_rows, mathematics),
            },
          },
        }
      }
    },
    {
      sheet_name: "Table I.B1.2a.4",
      parse: rows => {
        const average_row = findRow(rows, "OECD average")
        const country_rows = findCountryRows(rows)


        /* A country's average computational problem-solving score */
        const COMPUTATIONAL_PROBLEM_SOLVING = (row: Row) => ({
          value: num(row.B),        // country mean
          se: num(row.C),           // its standard error
        })

        return {
          indicators: {
            COMPUTATIONAL_PROBLEM_SOLVING_SCORES: {
              label: "Mean score in computational problem-solving",
              oecd_average: COMPUTATIONAL_PROBLEM_SOLVING(average_row),
              countries: mapRows(country_rows, COMPUTATIONAL_PROBLEM_SOLVING),
            },
          },
        }
      }
    },
  ],
}

/* Every spreadsheet this script reads. Download links are in scripts/data/README.md. */
const SPREADSHEETS = [CHAPTER_4, CHAPTER_2]

/* ---------- Helpers for sheets ---------- */

/* The row whose `column` (A unless given) is `label`, e.g. "OECD average". Stops if there
isn't one. */
function findRow(rows: Row[], label: string, column = "A") {
  const row = rows.find(row => text(row[column]).trim() === label)
  if (!row) fail(`No row labelled "${label}" in column ${column}.`)
  return row
}

/* Every row that has a participant column, keyed by iso3. Stops if the sheet's "*" marks
disagree with CAUTION, since caution is stored once per participant in PARTICIPANTS. */
function findCountryRows(rows: Row[], column = "A") {
  const country_rows: CountryRows = {}
  const disagree: string[] = []

  for (const row of rows) {
    const country = parseCountry(text(row[column]))
    if (!country) continue
    country_rows[country.iso3] = row
    // Paranoid check to make sure the 6 countries have the caution flag
    if (country.caution !== PARTICIPANTS[country.iso3].caution) disagree.push(country.country)
  }

  if (disagree.length > 0) {
    fail(`This sheet marks caution ("*") differently from CAUTION for: ${disagree.join(", ")}.`)
  }
  return country_rows
}

/* Converts a raw country label into its participant's name, iso3 code and caution flag, or null
if the label isn't a participant. */
function parseCountry(label: string) {
  /* Strip "*" because countries ending with "*" didn't meet OECD's sampling criteria, so
  results should be treated with caution. */
  /* Strip the small numbers because they indicate footnotes in some spreadsheets, for example
  "United Kingdom²" in Table I.B1.4.81 */
  const country = label.trim().replace(/[*¹²³⁴⁵⁶⁷⁸⁹]+$/, "")
  const iso3 = ISO3_BY_NAME.get(country)
  if (iso3 === undefined) return null
  return { country, iso3, caution: label.includes("*") }
}

// Use this only to read estimates that have the 
// value in the first column, S.E. in the second, and coverage flag in the third.
const readEstimate = (row: Row, column: string) => {
  const i = XLSX.utils.decode_col(column)
  return {
    value: num(row[column]),
    se: num(row[XLSX.utils.encode_col(i + 1)]),
    coverage: flag(row[XLSX.utils.encode_col(i + 2)]),
  }
}

/* OECD's breakdowns are all like this wherever the breakdowns are provided. */
type StudentColumns = {
  gender: { girls: string, boys: string },
  ses: { disadvantaged: string, advantaged: string },
  immigrant_background: { non_immigrant: string, immigrant: string },
  education_level: { lower_secondary: string, upper_secondary: string },
  programme: { vocational: string, general: string },
  school_ses: { disadvantaged: string, average: string, advantaged: string },
  school_location: { rural: string, town: string, city: string },
  school_type: { public: string, private: string },
}

function studentBreakdowns(
  rows: Row[],
  estimate: (row: Row, column: string) => object,
  columns: StudentColumns,
) {
  const average_row = findRow(rows, "OECD average")
  const country_rows = findCountryRows(rows)

  const group = (label: string, column: string): Indicator => ({
    label,
    oecd_average: estimate(average_row, column),
    countries: mapRows(country_rows, row => estimate(row, column)),
  })

  return {
    gender: {
      label: "Gender",
      groups: {
        girls: group("Girls", columns.gender.girls),
        boys: group("Boys", columns.gender.boys),
      },
    },
    ses: {
      label: "Socio-economic status",
      groups: {
        disadvantaged: group("Disadvantaged students", columns.ses.disadvantaged),
        advantaged: group("Advantaged students", columns.ses.advantaged),
      },
    },
    immigrant_background: {
      label: "Immigrant background",
      groups: {
        non_immigrant: group("Non-immigrant students", columns.immigrant_background.non_immigrant),
        immigrant: group("Immigrant students", columns.immigrant_background.immigrant),
      },
    },
    education_level: {
      label: "Education level",
      groups: {
        lower_secondary: group("Lower secondary (ISCED 2)", columns.education_level.lower_secondary),
        upper_secondary: group("Upper secondary (ISCED 3)", columns.education_level.upper_secondary),
      },
    },
    programme: {
      label: "Programme orientation",
      groups: {
        vocational: group("Pre-vocational or vocational", columns.programme.vocational),
        general: group("General or modular", columns.programme.general),
      },
    },
    school_ses: {
      label: "School socio-economic profile",
      groups: {
        disadvantaged: group("Disadvantaged schools", columns.school_ses.disadvantaged),
        average: group("Socio-economically average schools", columns.school_ses.average),
        advantaged: group("Advantaged schools", columns.school_ses.advantaged),
      },
    },
    school_location: {
      label: "School location",
      groups: {
        rural: group("Rural area or village (fewer than 3 000 people)", columns.school_location.rural),
        town: group("Town (3 000 to 100 000 people)", columns.school_location.town),
        city: group("City (over 100 000 people)", columns.school_location.city),
      },
    },
    school_type: {
      label: "Type of school",
      groups: {
        public: group("Public", columns.school_type.public),
        private: group("Private", columns.school_type.private),
      },
    },
  }
}

/* Turns { iso3: row } into { iso3: values }, using `parse` to pick the values out of each row. */
function mapRows(country_rows: CountryRows, parse: (row: Row) => object) {
  return Object.fromEntries(
    Object.entries(country_rows).map(([iso3, row]) => [iso3, parse(row)]),
  )
}

/* Some values have "m" or "c" indicating missing or insufficient data. */
const num = (v: unknown) => (typeof v === "number" ? v : null)
const text = (v: unknown) => (typeof v === "string" ? v : "")

/* "†" = the estimate covers 50–75% of the population. "‡" = than 50%.
Returning undefined instead of null makes it not show up in the JSON file. */
const flag = (v: unknown) => text(v) || undefined

/* ---------- Countries ---------- */

/* PISA's country codes, from "ISO codes for countries and economies used in this report"
(PISA 2025 Notes on Participating Countries and Economies). Every country needs a code so
it can be displayed on Plotly's maps. */
const PISA_CODES: Record<string, string> = {
  "Albania": "ALB", "Argentina": "ARG", "Armenia": "ARM", "Australia": "AUS", "Austria": "AUT",
  "Azerbaijan": "AZE", "Belgium": "BEL", "Brazil": "BRA", "Brunei Darussalam": "BRN",
  "B-S-J-Z (China)": "QCI", "Bulgaria": "BGR", "Cambodia": "KHM", "Canada": "CAN", "Chile": "CHL",
  "Colombia": "COL", "Costa Rica": "CRI", "Croatia": "HRV", "Cyprus": "QCY", "Czechia": "CZE",
  "Denmark": "DNK", "Dominican Republic": "DOM", "Dushanbe (Tajikistan)": "QTJ", "Ecuador": "ECU",
  "El Salvador": "SLV", "Estonia": "EST", "Finland": "FIN", "France": "FRA", "Georgia": "GEO",
  "Germany": "DEU", "Greece": "GRC", "Guatemala": "GTM", "Hong Kong (China)": "HKG",
  "Hungary": "HUN", "Iceland": "ISL", "Indonesia": "IDN", "Ireland": "IRL", "Israel": "ISR",
  "Italy": "ITA", "Japan": "JPN", "Jordan": "JOR", "Kazakhstan": "KAZ", "Kenya": "KEN",
  "Korea": "KOR", "Kosovo": "KSV", "Kurdistan Region (Iraq)": "QKI", "Kyrgyzstan": "KGZ",
  "Latvia": "LVA", "Lebanon": "LBN", "Lithuania": "LTU", "Luxembourg": "LUX",
  "Macao (China)": "MAC", "Malaysia": "MYS", "Malta": "MLT", "Mauritius": "MUS", "Mexico": "MEX",
  "Moldova": "MDA", "Mongolia": "MNG", "Montenegro": "MNE", "Morocco": "MAR", "Netherlands": "NLD",
  "New Zealand": "NZL", "North Macedonia": "MKD", "Norway": "NOR", "Palestinian Authority": "PSE",
  "Paraguay": "PRY", "Peru": "PER", "Philippines": "PHL", "Poland": "POL", "Portugal": "PRT",
  "Qatar": "QAT", "Romania": "ROU", "Rwanda": "RWA", "Saudi Arabia": "SAU", "Serbia": "SRB",
  "Singapore": "SGP", "Slovak Republic": "SVK", "Slovenia": "SVN", "Spain": "ESP", "Sweden": "SWE",
  "Switzerland": "CHE", "Chinese Taipei": "TAP", "Thailand": "THA", "Türkiye": "TUR",
  "Ukrainian regions (17 of 27)": "QUA", "United Arab Emirates": "ARE", "United Kingdom": "GBR",
  "United States": "USA", "Uruguay": "URY", "Uzbekistan": "UZB", "Viet Nam": "VNM",
  "Zambia": "ZMB",
}

/* Seven PISA codes aren't ISO3 codes, so Plotly's map can't place them. MAP_CODES swaps each
for its country's ISO3 code. Kosovo's "XKX" is a common stand-in, not an official ISO3 code,
and Plotly's map doesn't draw Kosovo, so the app shows it as a dot. */
const MAP_CODES: Record<string, string> = {
  QCI: "CHN", QCY: "CYP", QTJ: "TJK", KSV: "XKX", QKI: "IRQ", TAP: "TWN", QUA: "UKR",
}

/* The six countries that didn't meet PISA's sampling standards. */
const CAUTION = ["Albania", "Canada", "Netherlands", "New Zealand", "Norway", "United States"]

/* All PISA 2025 participants, keyed by iso3. */
const PARTICIPANTS: {
  [iso3: string]: {
    name: string,
    caution: boolean,
  }
} = {}
for (const [name, pisa_code] of Object.entries(PISA_CODES)) {
  const iso3 = MAP_CODES[pisa_code] ?? pisa_code
  PARTICIPANTS[iso3] = {
    name,
    caution: CAUTION.includes(name),
  }
}

const ISO3_BY_NAME = new Map(Object.entries(PARTICIPANTS).map(([iso3, { name }]) => [name, iso3]))

/* ---------- Building the JSON ---------- */

/* Checks what a sheet returned for one indicator, whatever its layout: stops on a country code
that isn't a participant, and logs the OECD average and missing participants. */
function checkIndicator({ oecd_average, countries }: Indicator) {
  const unknown = Object.keys(countries).filter(iso3 => !(iso3 in PARTICIPANTS))
  if (unknown.length > 0) fail(`Not participants' iso3 codes: ${unknown.join(", ")}.`)

  /* A participant missing here may be spelled differently in this sheet than in PISA_CODES. */
  const missing = Object.keys(PARTICIPANTS).filter(iso3 => !(iso3 in countries))
  const names = (codes: string[]) => codes.map(iso3 => PARTICIPANTS[iso3].name).join(", ")

  console.log(`      OECD average: ${JSON.stringify(oecd_average)}`)
  console.log(`      ${Object.keys(countries).length} of ${Object.keys(PARTICIPANTS).length} participants`)
  if (missing.length > 0) {
    console.log(`      Missing: ${names(missing)}. ` +
      `If that's unexpected, check how this sheet spells them.`)
  }
}

function statLink(file: string) {
  return `https://stat.link/${path.parse(file).name}`
}

function fail(message: string): never {
  console.error(`Error: ${message}`)
  process.exit(1)
}

function main() {
  const files = SPREADSHEETS.map(spreadsheet => spreadsheet.file)
  const missing = files.filter(file => !fs.existsSync(path.join(DATA_DIR, file)))
  if (missing.length > 0) {
    console.error(`Missing spreadsheets in ${DATA_DIR}/: ${missing.join(", ")}. ` +
      `See ${DATA_DIR}/README.md for where to download them.`)
    process.exit(1)
  }

  console.log(`Found spreadsheets in ${DATA_DIR}/: ${files.join(", ")}`)

  const all_indicators: Record<string, unknown> = {}
  const all_breakdowns: Record<string, unknown> = {}   // keyed by the indicator they break down

  for (const spreadsheet of SPREADSHEETS) {
    console.log(`Reading ${spreadsheet.file}`)
    const workbook: XLSX.WorkBook = XLSX.readFile(path.join(DATA_DIR, spreadsheet.file), {
      sheets: spreadsheet.sheets.map(sheet => sheet.sheet_name),
    })

    for (const { sheet_name, parse } of spreadsheet.sheets) {
      console.log(`  ${sheet_name}`)
      const worksheet = workbook.Sheets[sheet_name]
      if (!worksheet) fail(`Sheet "${sheet_name}" not found. Check its name in SPREADSHEETS.`)
      const rows = XLSX.utils.sheet_to_json<Row>(worksheet, { header: "A" })
      const { indicators = {}, breakdowns = {} } = parse(rows)
      const source = { table: sheet_name, statlink: statLink(spreadsheet.file) }

      for (const [name, indicator] of Object.entries(indicators)) {
        if (name in all_indicators) fail(`Duplicated indicator: ${name}.`)
        console.log(`    ${name}`)
        checkIndicator(indicator)
        all_indicators[name] = {
          label: indicator.label,
          source,
          oecd_average: indicator.oecd_average,
          countries: indicator.countries,
        }
      }

      for (const [indicator, by_name] of Object.entries(breakdowns)) {
        if (indicator in all_breakdowns) fail(`Duplicated breakdowns for: ${indicator}.`)
        all_breakdowns[indicator] = Object.fromEntries(
          Object.entries(by_name).map(([name, breakdown]) => {
            /* Each group gets its table's source, the same as an indicator, so a group is an indicator. */
            const groups = Object.fromEntries(
              Object.entries(breakdown.groups).map(([group, estimates]) => {
                console.log(`    ${indicator} by ${name}: ${group}`)
                checkIndicator(estimates)
                return [group, {
                  label: estimates.label,
                  source,
                  oecd_average: estimates.oecd_average,
                  countries: estimates.countries,
                }]
              }),
            )
            return [name, { label: breakdown.label, groups }]
          }),
        )
      }
    }
  }

  const orphans = Object.keys(all_breakdowns).filter(indicator => !(indicator in all_indicators))
  if (orphans.length > 0) fail(`Breakdowns for indicators no sheet returns: ${orphans.join(", ")}.`)

  const pisa_data = { PARTICIPANTS, INDICATORS: all_indicators, BREAKDOWNS: all_breakdowns }
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(pisa_data, null, 2), "utf-8")
  console.log(`Wrote ${OUTPUT_FILE}`)
}

main()
