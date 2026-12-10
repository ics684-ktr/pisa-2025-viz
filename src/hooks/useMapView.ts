import { useEffect, useEffectEvent, useRef, useState } from "react";
import Countries from "@/countries_coordinates.json";
import type { Iso3 } from "@/data";

/* Places Plotly's world map doesn't draw: too small at its default resolution,
or (Kosovo) not on its map at all, as well as the ones that have too little coverage to be
properly represented by the full country's outline. We show these as dots instead.
These positions, except TJK, IRQ, and CHN, are the label points (LABEL_Y, LABEL_X) from
Natural Earth's 1:50m Admin 0 countries, version 5.1.1: https://www.naturalearthdata.com */
export const DOT_POSITIONS: Partial<Record<Iso3, { lat: number; lon: number }>> = {
  HKG: { lat: 22.448829, lon: 114.097769 },
  MAC: { lat: 22.129735, lon: 113.556038 },
  SGP: { lat: 1.366587, lon: 103.816925 },
  MLT: { lat: 35.892886, lon: 14.433005 },
  XKX: { lat: 42.593587, lon: 20.860719 },

  // Coordinates of Dushanbe, Kurdistan, and Jiangsu respectively, all sourced from latlong.net.
  TJK: { lat: 38.560013, lon: 68.780777 },
  IRQ: { lat: 36.410339, lon: 44.387196 },
  CHN: { lat: 33.140171, lon: 119.788925 },
};

//Find and return the selected country's coordinates
function getCountryCoordinates(iso3: Iso3) {
  //for smaller places
  const dotPosition = DOT_POSITIONS[iso3];
  if (dotPosition) return dotPosition;

  const country = Countries.find((item) => item.cca3 === iso3);
  const lat = country?.latlng[0],
    lon = country?.latlng[1];
  //Return null if no country matches or fewer than two coordinates exist.
  if (!country || lat === undefined || lon === undefined) return null;

  //Return latitude and longitude from the coordinate array.
  return {
    lat,
    lon,
  };
}

export type MapView = { lat: number; lon: number; scale: number };

const WORLD: MapView = { lat: 0, lon: 0, scale: 1 };
const COUNTRY_ZOOM = 4;

function countryView(iso3: Iso3 | null): MapView | null {
  const coordinates = iso3 ? getCountryCoordinates(iso3) : null;
  return coordinates ? { ...coordinates, scale: COUNTRY_ZOOM } : null;
}

/* The map's centre and zoom. It follows the selected country: it flies to a country when one is
selected and back out to the whole world when it's cleared, however that happens (a click, the
search, the ranking, Back and Forward, or a pasted link). */
export function useMapView(selectedCountry: Iso3 | null) {
  const [view, setView] = useState(() => countryView(selectedCountry) ?? WORLD);

  // The latest view, including mid-animation, so a new move starts from where the map really is.
  const viewRef = useRef(view);
  const animationRef = useRef<number | null>(null);

  function stopAnimation() {
    if (animationRef.current !== null) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
  }

  useEffect(() => stopAnimation, []);

  function setCurrentView(next: MapView) {
    viewRef.current = next;
    setView(next);
  }

  //to smoothly zoom into the country that users selected
  function animateTo(target: MapView) {
    stopAnimation();

    const start = { ...viewRef.current };

    // Take the shortest route across the international date line.
    const lonDifference =
      ((((target.lon - start.lon + 180) % 360) + 360) % 360) - 180;

    const duration = window.matchMedia("(prefers-reduced-motion: reduce)")
      .matches
      ? 0
      : 1000;

    const startTime = performance.now();

    function animate(now: number) {
      const progress =
        duration === 0 ? 1 : Math.min((now - startTime) / duration, 1);

      // Ease in and out.
      const eased = progress * progress * (3 - 2 * progress);

      setCurrentView({
        lat: start.lat + (target.lat - start.lat) * eased,
        lon: start.lon + lonDifference * eased,
        scale: start.scale + (target.scale - start.scale) * eased,
      });

      if (progress < 1) {
        animationRef.current = requestAnimationFrame(animate);
      } else {
        animationRef.current = null;
      }
    }

    animationRef.current = requestAnimationFrame(animate);
  }

  const shownCountryRef = useRef(selectedCountry);

  // New effect event, neat!
  const moveToCountry = useEffectEvent((country: Iso3 | null) => {
    if (country === shownCountryRef.current) return;
    shownCountryRef.current = country;

    // Cleared: fly back out to the whole world.
    const target = country === null ? WORLD : countryView(country);
    if (target) animateTo(target);
  });

  // Whenever the selected country changes, just move to it. moveToCountry must be an effect event,
  // not a regular function, to prevent infinitely redefining the function.
  useEffect(() => {
    moveToCountry(selectedCountry);
  }, [selectedCountry]);

  return {
    view,

    // This is to sync this hook's map view state with the Plotly map's view state.
    handleUserMove(change: Partial<MapView>) {
      setCurrentView({
        lat: change.lat ?? viewRef.current.lat,
        lon: change.lon ?? viewRef.current.lon,
        scale: change.scale ?? viewRef.current.scale,
      });
    },
  };
}
