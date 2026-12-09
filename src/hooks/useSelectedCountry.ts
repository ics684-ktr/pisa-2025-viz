import { parseAsStringLiteral, useQueryState } from "nuqs";
import { ISO3_CODES, type Iso3 } from "@/data";

/* The selected country, kept in the URL as ?country=. Any component can read or change it; the
map flies to it whenever it changes (see useMapView). */
export function useSelectedCountry() {
  const [selectedCountry, setSelectedCountry] = useQueryState("country", parseAsStringLiteral(ISO3_CODES));

  return {
    selectedCountry,

    selectCountry(iso3: Iso3) {
      setSelectedCountry(iso3);
    },

    clearCountry() {
      setSelectedCountry(null);
    },
  };
}
