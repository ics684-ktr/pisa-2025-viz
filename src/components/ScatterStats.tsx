import { formatP } from "@/lib/format";

export type Shown = {
  line: boolean;
  equation: boolean;
  r: boolean;
  r2: boolean;
  p: boolean;
  n: boolean;
};

type Props = {
  show: Shown;
  onToggle: (key: keyof Shown) => void;
  fit: { m: number; b: number }; // y = mx + b
  stats: { n: number; r: number; r2: number; p: number };
};

export default function ScatterStats({ show, onToggle, fit, stats }: Props) {
  return (
    <aside className="stats-box">
      <h3>Explore the data by toggling the options below</h3>
      <fieldset>
        <legend>Line of Best Fit</legend>
        <label><input type="checkbox" checked={show.line} onChange={() => onToggle("line")} /> Show Line</label>
        <label><input type="checkbox" checked={show.equation} onChange={() => onToggle("equation")} /> Equation</label>
      </fieldset>
      <fieldset>
        <legend>Show Statistics</legend>
        <label><input type="checkbox" checked={show.r2} onChange={() => onToggle("r2")} /> R²</label>
        <label><input type="checkbox" checked={show.p} onChange={() => onToggle("p")} /> p-value</label>
        <label><input type="checkbox" checked={show.r} onChange={() => onToggle("r")} /> Correlation (r)</label>
        <label><input type="checkbox" checked={show.n} onChange={() => onToggle("n")} /> Countries (n)</label>
      </fieldset>

      <dl className="stats-values">
        {show.equation && <><dt>Equation:</dt><dd>y = {fit.m.toFixed(2)}x {fit.b >= 0 ? "+" : "−"} {Math.abs(fit.b).toFixed(2)}</dd></>}
        {show.r2 && <><dt>R²:</dt><dd>{stats.r2.toFixed(3)}</dd></>}
        {show.p && <><dt>p-value:</dt><dd>{formatP(stats.p)}</dd></>}
        {show.r && <><dt>r:</dt><dd>{stats.r.toFixed(3)}</dd></>}
        {show.n && <><dt>n:</dt><dd>{stats.n}</dd></>}
      </dl>
    </aside>
  );
}
