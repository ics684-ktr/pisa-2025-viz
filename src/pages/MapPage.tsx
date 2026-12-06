import { parseAsStringLiteral, useQueryState } from "nuqs";
import { Participants, ISO3_CODES, withAIUseData, Indicators, type Iso3, type IndicatorKey } from "@/data";
import CountrySearch from "@/components/CountrySearch";
import ValueFilter from "@/components/ValueFilter";
import WorldMap from "@/components/WorldMap";
import CountryPanel from "@/components/CountryPanel";
import IndicatorScatter from "@/components/IndicatorScatter";
import AIUseRanking from "@/components/AIUseRanking";
import { useMapView } from "@/hooks/useMapView";
import { useValueFilter } from "@/hooks/useValueFilter";
import MapDropdown from "@/components/MapDropdown";
import type { MapIndicator } from "@/lib/mapTraces";

const SEARCH_ENTRIES = ISO3_CODES.map((iso3) => ({
  iso3,
  country: Participants[iso3].name,
}));

// List of indicators available in the "map measure" dropdown
const MAP_INDICATORS = [
  "AIUSESCH",
  "USE_AI"
] as const satisfies readonly MapIndicator[];

const PERCENT_INDICATORS: readonly IndicatorKey[] = ["USE_AI", "ASSESS_AI_OUTPUT"];

export default function MapPage() {
  const [selectedCountry, setSelectedCountry] = useQueryState("country", parseAsStringLiteral(ISO3_CODES));
  const [selectedIndicator, setSelectedIndicator] = useQueryState(
    "indicator",
    parseAsStringLiteral(MAP_INDICATORS).withDefault("AIUSESCH")
  );
  const map = useMapView(selectedCountry);

  const filter = useValueFilter(Indicators[selectedIndicator].countries);
  const unit = PERCENT_INDICATORS.includes(selectedIndicator) ? "%" : "";

  //Update the selected country and smoothly move and zoom the map to it.
  function selectCountry(iso3: Iso3) {
    setSelectedCountry(iso3);
    map.flyToCountry(iso3);
  }

  function clearCountry() {
    setSelectedCountry(null);
    map.reset();
  }

  function changeIndicator(value: string) {
    const indicator = MAP_INDICATORS.find(i => value === i);
    if (!indicator) return;

    setSelectedIndicator(indicator);
    // Reset the range when changing indicators for now. Better UX may come later.
    filter.setRange({
      min: "",
      max: "",
    })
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
            onChange={changeIndicator}
          >
            <optgroup label="AI Use">
              <option value="AIUSESCH">AI use index</option>
              <option value="USE_AI">% who use AI for schoolwork</option>
            </optgroup>
            {/* <optgroup label="Assess AI"></optgroup>
            <optgroup label="Scores"></optgroup> */}
          </MapDropdown>
        </div>
        <div className="filter-group">
          <ValueFilter
            range={filter.range}
            onChange={filter.setRange}
            invalid={filter.invalid}
          />
          <p className="filter-summary" role="status">
            {filter.invalid
              ? "Filter paused: fix the range to apply it."
              : filter.active
                ? `${filter.matchingCountries.length} of ${withAIUseData.length} countries with AI data match. Gray also includes countries with missing data.`
                : "Showing all countries."}
          </p>
        </div>
      </div>
      <div className="map-dashboard">
        <div className="map-column">
          <WorldMap
            view={map.view}
            selectedIndicator={selectedIndicator}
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
