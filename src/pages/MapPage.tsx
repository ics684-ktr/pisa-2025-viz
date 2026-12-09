import { useState, type CSSProperties } from "react";
import { Breakdowns, Participants, PERCENT_INDICATORS, SCORE_INDICATORS } from "@/data";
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
import ButtonGroup from "@/components/ButtonGroup";
import { groupShortLabel } from "@/lib/mapTraces";
import AIUseByBreakdown from "@/components/AIUseByBreakdown";

/* The sidebars' widths on wide screens: defaults and drag limits, in px. */
const DEFAULT_LEFT = 330;
const DEFAULT_RIGHT = 440;
const LEFT_LIMITS = { min: 260, max: 560 };
const RIGHT_LIMITS = { min: 320, max: 820 };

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
        >
          <optgroup label="AI Use">
            <option value="AIUSESCH">AI use index</option>
            <option value="USE_AI">% who use AI for schoolwork</option>
            <option value="USE_AI_SUMMARISE">% who use AI to summarise text</option>
            <option value="USE_AI_RESEARCH">% who use AI to research a topic</option>
            <option value="USE_AI_DRAFT">% who use AI to draft texts</option>
            <option value="USE_AI_LEARN">% who use AI to help them learn</option>
          </optgroup>
          <optgroup label="Assess AI">
            <option value="ASSESS_AI_OUTPUT">% assessed AI in class</option>
          </optgroup>
          <optgroup label="Scores">
            <option value="SCIENCE_SCORES">Science</option>
            <option value="MATHEMATICS_SCORES">Math</option>
            <option value="READING_SCORES">Reading</option>
            <option value="COMPUTATIONAL_PROBLEM_SOLVING_SCORES">Computational problem-solving</option>
          </optgroup>
        </MapDropdown>
        <MapDropdown
          label={breakdownAvailable ? "Breakdown" : "Breakdown (not available)"}
          value={activeBreakdown ?? "none"}
          onChange={selectBreakdown}
          disabled={!breakdownAvailable}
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
