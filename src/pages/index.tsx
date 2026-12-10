import HomePage from "./HomePage";
import TourPage from "./TourPage";
import MapPage from "./MapPage";
import AboutPage from "./AboutPage";

export const PAGES = [
    { path: "/", label: "Home", element: <HomePage /> },
    { path: "/tour", label: "Tour", element: <TourPage /> },
    { path: "/map", label: "Map", element: <MapPage /> },
    { path: "/about", label: "About", element: <AboutPage /> }
];