import HomePage from "./HomePage";
import MapPage from "./MapPage";
/* import StatsPage from "./StatisticsPage"; */
import AboutPage from "./AboutPage";

export const PAGES = [
    { path: "/", label: "Home", element: <HomePage /> },
    { path: "/map", label: "Map", element: <MapPage /> },
    /* { path: "/stats", label: "Statistics", element: <StatsPage /> }, */
    { path: "/about", label: "About", element: <AboutPage /> }
];