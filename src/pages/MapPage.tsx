import { type IndicatorKey } from "@/data";
import CountryPicker from "@/components/CountryPicker";
import ValueFilter from "@/components/ValueFilter";
import WorldMap from "@/components/WorldMap";
import CountryPanel from "@/components/CountryPanel";
import OutcomesByAIUse from "@/components/OutcomesByAIUse";
import IndicatorScatter from "@/components/IndicatorScatter";
import CountryRanking from "@/components/CountryRanking";
import { useMapSettings } from "@/hooks/useMapSettings";
import MapDropdown from "@/components/MapDropdown";
import ButtonGroup from "@/components/ButtonGroup";
import { groupShortLabel } from "@/lib/mapTraces";

const PERCENT_INDICATORS: readonly IndicatorKey[] = [
  "USE_AI",
  "USE_AI_SUMMARISE",
  "USE_AI_RESEARCH",
  "USE_AI_DRAFT",
  "USE_AI_LEARN",
  "ASSESS_AI_OUTPUT",
];

/* The map page: the controls above the map, then the map, country panel, scatterplot and ranking.
Each of those reads the URL state it needs itself (useMapSettings, useSelectedCountry). */
export default function MapPage() {
  const {
    selectedIndicator,
    selectIndicator,
    activeBreakdown,
    selectBreakdown,
    selectGroup,
    activeGroup,
    groups,
    filter,
  } = useMapSettings();

  const groupOptions = Object.entries(groups).map(([key, group]) => ({
    value: key,
    label: groupShortLabel(key, group),
  }));

  const unit = PERCENT_INDICATORS.includes(selectedIndicator) ? "%" : "";
  const step = unit === "%" ? 1 : 0.05; // for the filter inputs' arrows

  return (
    <>
      <div className="map-controls">
        <CountryPicker />
        <div className="map-dropdowns">
          <MapDropdown
            label="Map measure"
            value={selectedIndicator}
            hint={`Range: ${filter.dataMin.toFixed(1)}${unit} to ${filter.dataMax.toFixed(1)}${unit}`}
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
              <option disabled>% assessed AI in class</option>
            </optgroup>
            <optgroup label="Scores">
              <option disabled>Science</option>
              <option disabled>Math</option>
              <option disabled>Reading</option>
              <option disabled>Computational problem solving</option>
            </optgroup>
            {/* <optgroup label="Assess AI"></optgroup>
            <optgroup label="Scores"></optgroup> */}
          </MapDropdown>
          <div className="map-split">
            <MapDropdown
              label="Breakdown"
              value={activeBreakdown ?? "none"}
              onChange={selectBreakdown}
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
            <div className={activeBreakdown ? undefined : "is-hidden"}>
              <ButtonGroup
                label="Group"
                options={groupOptions}
                value={activeGroup ?? ""}
                onChange={selectGroup}
              />
            </div>
          </div>
        </div>
        <div className="filter-group">
          <ValueFilter
            range={filter.range}
            step={step}
            unitLabel={unit}
            onChange={filter.setRange}
            invalid={filter.invalid}
          />
          <p className="filter-summary" role="status">
            {filter.invalid
              ? "Filter paused: fix the range to apply it."
              : filter.active
                ? `${filter.matchingCountries.length} of ${filter.withDataCount} countries with data match. Gray also includes countries with missing data.`
                : "Showing all countries."}
          </p>
        </div>
      </div>
      <div className="map-dashboard">
        <div className="map-column">
          <WorldMap />
          <div className="map-details">
            <CountryPanel />
            <OutcomesByAIUse />
          </div>
        </div>
        <aside className="ai-sidebar" aria-label="AI use statistics">
          <IndicatorScatter />
          <CountryRanking />
        </aside>
      </div>
    </>
  );
}
