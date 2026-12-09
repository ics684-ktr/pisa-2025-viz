# Source spreadsheets

`npm run build:data` reads OECD spreadsheets from this folder and writes the JSON the site uses. The spreadsheets aren't committed (see `.gitignore`), so download each one listed below into this folder before running the build (will add more as we need). Keep OECD's file names.

| File | Download | What it is
| --- | --- | --- |
| `xmra2f.xlsx` | <https://stat.link/xmra2f> | PISA 2025 Results (Volume I), Annex B1, Chapter 4 tables |
| `mrq53f.xlsx`| <https://stat.link/mrq53f> | PISA 2025 Results (Volume I), Annex B1, Chapter 2 tables |

After running the build, commit the generated `src/pisa_data.json`.

# Adding spreadsheets and indicators
The file is split into sections:
- **Settings and types:** where files are read from and written to, and the shapes parsers return.
- **Spreadsheets:** each workbook and the list of its sheets, plus `SPREADSHEETS`, the list of workbooks.
- **Sheets:** one function per sheet (or per layout several sheets share) that says how to read it, with its column letters written out.
- **Reading rows and cells:** helpers any sheet can use, such as `findRow`, `findCountryRows`, `expectHeader`, `readEstimate` and `num`.
- **Countries:** the 91 participants, their codes and which ones need caution.
- **Building the JSON:** `main`, which runs every sheet, checks what it returns and writes `src/pisa_data.json`.

To add a new spreadsheet and parse its indicators:
1. Add a row for it in the table above.
2. Define a spreadsheet for it in `scripts/build-data.ts` under **Spreadsheets**, and write its functions to parse its sheets under **Sheets**.
3. Add it to `SPREADSHEETS`.
4. Run `npm run build:data` and use the new indicators in the source code.

For example, to add the indicator of the percent of students tasked with assessing AI output, which is in Table I.B1.4.68 of `xmra2f.xlsx`:
```
function assessAiOutputSheet(sheet_name: string): Sheet {
  return {
    sheet_name,
    parse: rows => {
      const average_row = findRow(rows, "OECD average")
      const country_rows = findCountryRows(rows)

      return {
        indicators: {
          ASSESS_AI_OUTPUT: {
            label: "% tasked in lessons to assess AI output",
            oecd_average: readEstimate(average_row, "B"),     // % of students
            countries: mapRows(country_rows, row => readEstimate(row, "B")),
          },
        },
      }
    },
  }
}

const CHAPTER_4: Spreadsheet = {
  file: "xmra2f.xlsx",
  sheets: [
    ...
    assessAiOutputSheet("Table I.B1.4.68"),
  ],
}
```

Chapter 4's tables give each estimate as three columns (value, S.E. and a coverage mark), so many parsers can use `readEstimate(row, column)` to read them. Chapter 2's score tables have no mark column, so `scoreSheet` reads their value and S.E. columns directly.

To add breakdowns for an indicator, return them under `breakdowns`, keyed by that indicator. Tables I.B1.4.54–59 and 68 all have the same student and school breakdowns, so `studentBreakdowns` builds them from each group's value column:
```
return {
  breakdowns: {
    AIUSESCH: studentBreakdowns(rows, readEstimate, {
      gender: { girls: "B", boys: "E" },
      ...
    }),
  },
}
```

To add a student outcome by how often students use AI, return it under `by_frequency`, keyed by the outcome. `byFrequency` builds one purpose's five indicators from each frequency's value column. Table I.B1.4.61 (science, read by `scienceByFrequencySheet`) returns `raw` and `adjusted` for each purpose; Tables I.B1.4.64–66 share one layout and are all built by `attitudeSheet`, which returns `raw` only:
```
return {
  by_frequency: {
    science: {
      label: "Mean score in science",
      purposes: {
        summarise: {
          label: AI_PURPOSES.summarise,
          raw: byFrequency(rows, { never: "B", yearly: "E", monthly: "H", weekly: "K", daily: "N" }),
          adjusted: byFrequency(rows, { never: "Q", yearly: "T", monthly: "W", weekly: "Z", daily: "AC" }),
        },
        ...
      },
    },
  },
}
```

A column letter that points at the wrong column gives plausible but wrong numbers, so check headers with `expectHeader(rows, "B8", "Never or almost never")`, which stops the build if that cell doesn't hold that text. `byFrequency` already checks each frequency's header in row 8; parsers check the headers above it (the purpose, raw or adjusted) themselves. Don't find a row by its index in `rows`: `sheet_to_json` skips blank rows, so `rows[7]` isn't always row 8. `expectHeader` uses the row number SheetJS stores on each row instead.

If the build changes the shape of `src/pisa_data.json`, update the `PisaDataFile` type in `src/data.ts` too (see the root README).
