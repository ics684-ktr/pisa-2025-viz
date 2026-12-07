import { parseAsStringLiteral, useQueryState } from "nuqs";
import { Participants, ISO3_CODES, type Iso3, type IndicatorKey } from "@/data";
import CountrySearch from "@/components/CountrySearch";
import ValueFilter from "@/components/ValueFilter";
import WorldMap from "@/components/WorldMap";
import CountryPanel from "@/components/CountryPanel";
import IndicatorScatter from "@/components/IndicatorScatter";
import AIUseRanking from "@/components/AIUseRanking";
import { useMapView } from "@/hooks/useMapView";
import { useMapSettings } from "@/hooks/useMapSettings";
import MapDropdown from "@/components/MapDropdown";
import ButtonGroup from "@/components/ButtonGroup";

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
    selectBreakdownGroup,
    groupOptions,
    activeGroup,
    activeEstimates,
    filter,
  }  = useMapSettings();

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
      <div className="page-header">
      </div>
      <div className="map-controls">
        <CountrySearch
          participants={SEARCH_ENTRIES}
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
                value={activeGroup?.key ?? ""}
                onChange={selectBreakdownGroup}
              />
            </div>
          </div>
        </div>
        <div className="filter-group">
          <ValueFilter
            range={filter.range}
            step={step}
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
            activeEstimates={activeEstimates}
            selectedCountry={selectedCountry}
            highlightedCountries={filter.matchingCountries}
            onSelectCountry={selectCountry}
            onUserMove={map.handleUserMove}
          />
          <CountryPanel iso3={selectedCountry} onClear={clearCountry} />
        </div>
        <aside className="ai-sidebar" aria-label="AI use statistics">
          <IndicatorScatter
            selectedCountry={selectedCountry}
            onSelectCountry={selectCountry}
          />
          <AIUseRanking
            selectedCountry={selectedCountry}
            onSelectCountry={selectCountry}
          />
        </aside>
      </div>
    </>
  );
}
