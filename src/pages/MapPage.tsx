import { parseAsStringLiteral, useQueryState } from "nuqs";
import { Participants, ISO3_CODES, type Iso3, type IndicatorKey } from "@/data";
import CountryPicker from "@/components/CountryPicker";
import ValueFilter from "@/components/ValueFilter";
import WorldMap from "@/components/WorldMap";
import CountryPanel from "@/components/CountryPanel";
import IndicatorScatter from "@/components/IndicatorScatter";
import CountryRanking from "@/components/CountryRanking";
import { useMapView } from "@/hooks/useMapView";
import { useMapSettings } from "@/hooks/useMapSettings";
import MapDropdown from "@/components/MapDropdown";
import ButtonGroup from "@/components/ButtonGroup";
import { groupShortLabel } from "@/lib/mapTraces";

const SEARCH_ENTRIES = ISO3_CODES.map((iso3) => ({
  iso3,
  country: Participants[iso3].name,
}));

const PERCENT_INDICATORS: readonly IndicatorKey[] = ["USE_AI", "ASSESS_AI_OUTPUT"];

export default function MapPage() {
  const [selectedCountry, setSelectedCountry] = useQueryState("country", parseAsStringLiteral(ISO3_CODES));
  const map = useMapView(selectedCountry);

  const {
    selectedIndicator,
    selectIndicator,
    selectedBreakdown,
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

  //Update the selected country and smoothly move and zoom the map to it.
  function selectCountry(iso3: Iso3) {
    setSelectedCountry(iso3);
    map.flyToCountry(iso3);
  }

  function clearCountry() {
    setSelectedCountry(null);
    map.reset();
  }

  return (
    <>
      <div className="map-controls">
        <CountryPicker
          participants={SEARCH_ENTRIES}
          selectedCountry={selectedCountry}
          onSelectCountry={(entry) => {
            selectCountry(entry.iso3);
          }}
        />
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
              value={selectedBreakdown ?? "none"}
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
            <div className={selectedBreakdown ? undefined : "is-hidden"}>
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
          <WorldMap
            view={map.view}
            selectedIndicator={selectedIndicator}
            selectedBreakdown={selectedBreakdown}
            activeGroup={activeGroup}
            selectedCountry={selectedCountry}
            highlightedCountries={filter.matchingCountries}
            onSelectCountry={selectCountry}
            onUserMove={map.handleUserMove}
          />
          <CountryPanel
            iso3={selectedCountry}
            selectedIndicator={selectedIndicator}
            selectedBreakdown={selectedBreakdown ?? undefined}
            selectedGroup={activeGroup ?? undefined}
            onClear={clearCountry}
          />
        </div>
        <aside className="ai-sidebar" aria-label="AI use statistics">
          <IndicatorScatter
            selectedCountry={selectedCountry}
            onSelectCountry={selectCountry}
          />
          <CountryRanking
            selectedCountry={selectedCountry}
            selectedIndicator={selectedIndicator}
            selectedBreakdown={selectedBreakdown ?? undefined}
            selectedGroup={activeGroup ?? undefined}
            onSelectCountry={selectCountry}
          />
        </aside>
      </div>
    </>
  );
}
