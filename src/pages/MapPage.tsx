import { useState, type CSSProperties, type ReactNode } from "react";
import { Breakdowns, Participants, PERCENT_INDICATORS, SCORE_INDICATORS, type BreakdownKey, type IndicatorKey } from "@/data";
import CountryPicker from "@/components/CountryPicker";
import ValueFilter from "@/components/ValueFilter";
import WorldMap from "@/components/WorldMap";
import CountryPanel from "@/components/CountryPanel";
import OutcomesByAIUse from "@/components/OutcomesByAIUse";
import IndicatorScatter from "@/components/IndicatorScatter";
import CountryRanking from "@/components/CountryRanking";
import ColumnResizer from "@/components/ColumnResizer";
import { useMapSettings } from "@/hooks/useMapSettings";
import { useSelectedCountry } from "@/hooks/useSelectedCountry";
import MapDropdown from "@/components/MapDropdown";
import IndicatorOptions from "@/components/IndicatorOptions";
import ButtonGroup from "@/components/ButtonGroup";
import { groupShortLabel } from "@/lib/mapTraces";
import AIUseByBreakdown from "@/components/AIUseByBreakdown";
import InfoTip from "@/components/InfoTip";

/* The sidebars' widths on wide screens: defaults and drag limits, in px. */
const DEFAULT_LEFT = 330;
const DEFAULT_RIGHT = 440;
const LEFT_LIMITS = { min: 260, max: 560 };
const RIGHT_LIMITS = { min: 320, max: 820 };

const MEASURE_INFO: Record<IndicatorKey, ReactNode> = {
  AIUSESCH: (
    <>
      An index calculated by the OECD representing how often students use AI chatbots for four school tasks (summarising a text, researching a new topic, drafting writing, and "to help me learn"), combined into one score. 0 is the OECD average.
      See "AI use at school (AIUSESCH)" in Chapter 22 of the PISA 2025 Technical Report (OECD, 2026) for information about the index.
    </>
  ),
  USE_AI: (
    <>
      Students who reported using AI chatbots for at least one of four school tasks (summarising a text, researching a new
      topic, drafting writing, or "to help me learn"), at least only once or twice a year.
    </>
  ),
  USE_AI_SUMMARISE: <>Students who reported using AI chatbots to summarise a text they had to read, at least once or twice a year.</>,
  USE_AI_RESEARCH: <>Students who reported using AI chatbots to do preliminary research on a new topic, at least once or twice a year.</>,
  USE_AI_DRAFT: <>Students who reported using AI chatbots to draft texts for writing assignments, at least once or twice a year.</>,
  USE_AI_LEARN: <>Students who reported using AI chatbots "to help me learn", at least once or twice a year.</>,
  ASSESS_AI_OUTPUT: (
    <>
      Students who reported being tasked with assessing the quality of information from AI chatbots at least
      sometimes.
    </>
  ),
  SCIENCE_SCORES: <>Students' average score on the PISA 2025 science test.</>,
  MATHEMATICS_SCORES: <>Students' average score on the PISA 2025 mathematics test.</>,
  READING_SCORES: <>Students' average score on the PISA 2025 reading test.</>,
  COMPUTATIONAL_PROBLEM_SOLVING_SCORES: <>Students' average score on the PISA 2025 computational problem-solving test.</>,
};

const GROUP_TOOLTIPS: Record<BreakdownKey, string> = {
  gender: "Girls and boys.",
  ses: "The bottom and top quarter of students by socio-economic status, within each country.",
  immigrant_background: "Immigrant: both parents born in another country. Non-immigrant: at least one parent born in the country.",
  education_level: "Lower secondary (ISCED 2) or upper secondary (ISCED 3).",
  programme: "A general or a vocational programme.",
  school_ses: "A socio-economically disadvantaged (advantaged) school is a school in the bottom (top) quarter of the index of ESCS in the relevant country/economy.",
  school_location: "Rural: < 3000, Town: < 100,000, City 100,000+.",
  school_type: "Public or private school.",
}

const BREAKDOWN_INFO: Record<BreakdownKey, ReactNode> = {
  gender: (
    <>
      Girls and boys, as recorded by their schools and checked against students' own answers. PISA reports no
      other genders, so non-binary students aren't included.
    </>
  ),
  ses: (
    <>
      Disadvantaged and advantaged students are the bottom and top quarter of the PISA index of economic, social
      and cultural status (ESCS) within their own country. The index combines parents' education, parents'
      occupations and home possessions.
    </>
  ),
  immigrant_background: (
    <>
      Immigrant students have a mother and father who were both born outside the country where the student took
      the test. This includes students born abroad and students born in the country. Non-immigrant students have
      at least one parent born in the country.
    </>
  ),
  education_level: (
    <>
      Whether students are in lower secondary (ISCED 2) or upper secondary (ISCED 3) education, as classified by
      the International Standard Classification of Education (ISCED 2011). Which level 15-year-olds are in
      depends on each country's school system.
    </>
  ),
  programme: (
    <>
      Whether students are in a general programme or a pre-vocational or vocational one, as classified by ISCED
      2011. Vocational students are reported in only 52 of the 85 countries with AI data.
    </>
  ),
  school_ses: (
    <>
      Schools grouped by their students' socio-economic status (ESCS). Disadvantaged and advantaged schools are
      the bottom and top quarter of schools within each country.
    </>
  ),
  school_location: (
    <>
      Schools grouped by the size of the community they are in: a rural area or village (fewer than 3,000 people),
      a town (3,000 to 100,000 people) or a city (over 100,000 people).
    </>
  ),
  school_type: (
    <>
      Schools are public or private depending on whether a public agency or a private entity has the final say
      over the school's affairs.
    </>
  ),
}

/* The page's style: CSS variables the grid columns read. */
type ColumnWidths = CSSProperties & Record<"--left-w" | "--right-w", string>;

/* A width kept in this browser's localStorage, so a resized sidebar stays resized. Storage can be
blocked (private windows), so every read and write is allowed to fail. */
function useStoredWidth(key: string, fallback: number) {
  const [width, setWidth] = useState(() => {
    try {
      const stored = Number(window.localStorage.getItem(key));
      return Number.isFinite(stored) && stored > 0 ? stored : fallback;
    } catch {
      return fallback;
    }
  });

  function save(next: number) {
    setWidth(next);
    try {
      window.localStorage.setItem(key, String(next));
    } catch {
      // Not remembered, but the resize still applies.
    }
  }

  return [width, save] as const;
}

/* The map page, in three columns on wide screens: the country panel and ranking on the left, the
settings bar and map in the middle, the charts scrolling on the right. The sidebars can be resized.
On phones the map takes the screen and each sidebar slides in from its own side. Each component
reads the URL state it needs itself (useMapSettings, useSelectedCountry). */
export default function MapPage() {
  const {
    activeIndicator,
    selectIndicator,
    activeBreakdown,
    selectBreakdown,
    selectGroup,
    activeGroup,
    groups,
    filter,
  } = useMapSettings();
  const { selectedCountry } = useSelectedCountry();

  // Phones: which sidebar is slid open over the map, if either.
  const [drawer, setDrawer] = useState<"country" | "charts" | null>(null);

  const [leftWidth, setLeftWidth] = useStoredWidth("pisa-left-width", DEFAULT_LEFT);
  const [rightWidth, setRightWidth] = useStoredWidth("pisa-right-width", DEFAULT_RIGHT);
  const columnWidths: ColumnWidths = { "--left-w": `${leftWidth}px`, "--right-w": `${rightWidth}px` };

  const groupOptions = Object.entries(groups).map(([key, group]) => ({
    value: key,
    label: groupShortLabel(key, group),
  }));

  const unit = PERCENT_INDICATORS.some(i => activeIndicator === i) ? "%" : "";
  const isScoreIndicator = SCORE_INDICATORS.some(i => activeIndicator === i);
  const isPercentIndicator = PERCENT_INDICATORS.some(i => activeIndicator === i);
  const step = (isScoreIndicator || isPercentIndicator) ? 1 : 0.05 // for the filter inputs' arrows

  const breakdownAvailable = !!Breakdowns[activeIndicator];

  return (
    <div className="map-page" style={columnWidths}>
      <div className="settings-bar" role="group" aria-label="Map settings">
        <CountryPicker />
        <MapDropdown
          label="Map measure"
          value={activeIndicator}
          onChange={selectIndicator}
          info={
            <InfoTip label="this measure">{MEASURE_INFO[activeIndicator]}</InfoTip>
          }
        >
          <IndicatorOptions />
        </MapDropdown>
        <MapDropdown
          label={breakdownAvailable ? "Breakdown" : "Breakdown (not available)"}
          value={activeBreakdown ?? "none"}
          onChange={selectBreakdown}
          disabled={!breakdownAvailable}
          info={
            <InfoTip label="breakdowns">
              {/* The chosen breakdown's groups, or what breakdowns do when none is chosen. */}
              {activeBreakdown ? BREAKDOWN_INFO[activeBreakdown] : (
                <>
                  Show the measure for one group of students at a time. Small groups are missing in some countries and will show as "no data." Currently this site does not support breakdowns for mean scores.
                </>
              )}
            </InfoTip>
          }
        >
          <option value="none">None (all students)</option>
          <optgroup label="Students">
            <option value="ses">Socio-economic status</option>
            <option value="immigrant_background">Immigrant background</option>
            <option value="education_level">Education level</option>
            <option value="programme">Programme orientation</option>
            <option value="gender">Gender</option>
          </optgroup>
          <optgroup label="Schools">
            <option value="school_ses">School socio-economic profile</option>
            <option value="school_location">School location</option>
            <option value="school_type">Type of school</option>
          </optgroup>
        </MapDropdown>
        {/* Only takes up space when something is split. */}
        {activeBreakdown && (
          <ButtonGroup
            title={GROUP_TOOLTIPS[activeBreakdown]}
            label="Group"
            options={groupOptions}
            value={activeGroup ?? ""}
            onChange={selectGroup}
          />
        )}
        {/* The value filter, at the far right, folds into a pop-out whose button shows how many
        countries match. */}
        <details className="filter-pop">
          <summary className={filter.active ? "is-active" : undefined}>
            Filter{filter.active ? ` · ${filter.matchingCountries.length}` : ""}
          </summary>
          <div className="filter-pop__panel">
            <ValueFilter
              range={filter.range}
              step={step}
              unitLabel={unit}
              onChange={filter.setRange}
              invalid={filter.invalid}
            />
            <p className="filter-summary">
              Range: {filter.dataMin.toFixed(1)}{unit} to {filter.dataMax.toFixed(1)}{unit}
            </p>
            <p className="filter-summary" role="status">
              {filter.invalid
                ? "Filter paused: fix the range to apply it."
                : filter.active
                  ? `${filter.matchingCountries.length} of ${filter.withDataCount} countries with data match. Gray also includes countries with missing data.`
                  : "Showing all countries."}
            </p>
          </div>
        </details>
      </div>

      {/* Phones: a button for each sidebar, above the map. */}
      <div className="drawer-toggles">
        <button type="button" onClick={() => setDrawer("country")}>
          ‹ {selectedCountry ? Participants[selectedCountry].name : "OECD average"} &amp; ranking
        </button>
        <button type="button" onClick={() => setDrawer("charts")}>Charts ›</button>
      </div>
      {drawer && <div className="drawer-scrim" onClick={() => setDrawer(null)} aria-hidden="true" />}

      <div className="map-page__map">
        <WorldMap />
        {/* The source, on the map rather than in the footer, so the page doesn't scroll. */}
        <p className="map-source">Source: OECD, PISA 2025 Results (Volume I)</p>
      </div>

      <aside className={drawer === "country" ? "map-page__side is-open" : "map-page__side"} aria-label="Selected country and ranking">
        <button type="button" className="drawer-close" onClick={() => setDrawer(null)}>‹ Hide</button>
        <ColumnResizer
          side="left"
          label="Resize the country panel"
          width={leftWidth}
          {...LEFT_LIMITS}
          onResize={setLeftWidth}
          onReset={() => setLeftWidth(DEFAULT_LEFT)}
        />
        <div className="side-card">
          <CountryPanel />
          <CountryRanking />
        </div>
      </aside>

      <ColumnResizer
        side="right"
        label="Resize the charts"
        width={rightWidth}
        {...RIGHT_LIMITS}
        onResize={setRightWidth}
        onReset={() => setRightWidth(DEFAULT_RIGHT)}
      />
      <div className={drawer === "charts" ? "map-page__charts is-open" : "map-page__charts"}>
        <button type="button" className="drawer-close" onClick={() => setDrawer(null)}>Hide ›</button>
        <div className="chart-section">
          <IndicatorScatter />
        </div>
        <div className="chart-section">
          <OutcomesByAIUse />
        </div>
        <div className="chart-section">
          <AIUseByBreakdown />
        </div>
      </div>
    </div>
  );
}
