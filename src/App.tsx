import { Routes, Route } from "react-router";
import Layout from "./components/Layout";
import { PAGES } from "./pages";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        {PAGES.map((p) => (
          <Route key={p.path} path={p.path} element={p.element} />
        ))}
      </Route>
    </Routes>
  );
}