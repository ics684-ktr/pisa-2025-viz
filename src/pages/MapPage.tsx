import { useQueryState } from "nuqs";
import { Participants, AIUseIndex, withAIUseData } from "@/data";
import CountrySearch from "@/components/CountrySearch";
import ValueFilter from "@/components/ValueFilter";
import WorldMap from "@/components/WorldMap";
import CountryPanel from "@/components/CountryPanel";
import IndicatorScatter from "@/components/IndicatorScatter";
import AIUseRanking from "@/components/AIUseRanking";
import { useMapView } from "@/hooks/useMapView";
import { useValueFilter } from "@/hooks/useValueFilter";

const SEARCH_ENTRIES = Object.entries(Participants).map(([iso3, country]) => ({
  iso3,
  country: country.name,
}));

export default function MapPage() {
  const [selectedCountry, setSelectedCountry] = useQueryState("country");
  const map = useMapView(selectedCountry);
  const filter = useValueFilter(AIUseIndex);

  //Update the selected country and smoothly move and zoom the map to it.
  function selectCountry(iso3: string) {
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
          onSelectCountry={(entry) => selectCountry(entry.iso3)}
        />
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
