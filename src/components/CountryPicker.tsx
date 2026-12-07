import { useState } from "react";
import { Participants, type Iso3 } from "@/data";

//define country
type Participant = {
  country: string;
  iso3: Iso3;
};

//to receive from App.tsx
type Props = {
  participants: Participant[];
  selectedCountry: Iso3 | null;
  onSelectCountry: (country: Participant) => void;
};

export default function CountryPicker({
  //to forward the entry to App.tsx
  participants,
  selectedCountry,
  onSelectCountry,
}: Props) {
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

  //the search bar will be empty
  function selectCountry(country: Participant) {
    onSelectCountry(country);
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
      <span id="country-picker-label" className="search-label">
        Country
      </span>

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
                <button type="button" onClick={() => selectCountry(item)}>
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
