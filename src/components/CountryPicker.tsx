import { useState } from "react";
import { ISO3_CODES, Participants, type Iso3 } from "@/data";
import { useSelectedCountry } from "@/hooks/useSelectedCountry";
import InfoTip from "@/components/InfoTip";

//define country
type Participant = {
  country: string;
  iso3: Iso3;
};

// Every participant, in the order of the country list.
const participants: Participant[] = ISO3_CODES.map((iso3) => ({
  iso3,
  country: Participants[iso3].name,
}));

export default function CountryPicker() {
  const { selectedCountry, selectCountry } = useSelectedCountry();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  //if empty spaces exist, trim it
  //standardize it to lower case
  const normalizedQuery = query.trim().toLowerCase();
  //to look for country
  const matches = normalizedQuery
    ? participants.filter(({ country }) =>
      country.toLowerCase().includes(normalizedQuery)
    )
    : [];

  //select the country, then empty the search bar and close the list
  function pickCountry(country: Participant) {
    selectCountry(country.iso3);
    setQuery("");
    setOpen(false);
  }

  return (
    <div
      className="country-search country-picker"
      onBlur={(e) => {
        if (e.currentTarget.contains(e.relatedTarget)) return;
        setOpen(false);
      }}
    >
      <div className="search-label map-dropdown__name">
        <span id="country-picker-label">Country ({participants.length} countries)</span>
        <InfoTip label="the countries">
          All 91 PISA 2025 participants: 38 OECD members and 53 partner countries and economies. Note: some only participated as representative regions or cities, such as Beijing-Shanghai-Jiangsu-Zhejiang (China). 85 have data on AI use.
        </InfoTip>
      </div>

      <button
        type="button"
        className="country-picker__trigger"
        aria-labelledby="country-picker-label"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span className={selectedCountry ? "country-picker__value" : "country-picker__value country-picker__placeholder"}>
          {selectedCountry ? Participants[selectedCountry].name : "Select a country"}
        </span>
        <svg
          className="country-picker__chevron"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div className="country-picker__panel" tabIndex={-1}>
          <div className="country-picker__search">
            <svg
              className="search-icon"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <circle cx="10.5" cy="10.5" r="6.5" />
              <path d="m16 16 4.5 4.5" />
            </svg>
            <input
              type="search"
              placeholder="Search countries"
              aria-label="Search countries"
              autoComplete="off"
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>

          <ul className="search-results country-picker__list" aria-label="Countries">
            {(normalizedQuery ? matches : participants).map((item) => (
              <li key={item.iso3}>
                <button type="button" onClick={() => pickCountry(item)}>
                  <span>{item.country}</span>
                  <span className="search-country-code">{item.iso3}</span>
                </button>
              </li>
            ))}
            {normalizedQuery && matches.length === 0 && (
              <li className="search-empty">No countries found. Please try again.</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
