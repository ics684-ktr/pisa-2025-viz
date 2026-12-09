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

/* The fitted line and statistics toggles, one per line under the scatter, each statistic's value on
the right while it's on. */
export default function ScatterStats({ show, onToggle, fit, stats }: Props) {
  const toggles: { key: keyof Shown; label: string; value?: string }[] = [
    { key: "line", label: "Show Line" },
    { key: "equation", label: "Equation", value: `y = ${fit.m.toFixed(2)}x ${fit.b >= 0 ? "+" : "−"} ${Math.abs(fit.b).toFixed(2)}` },
    { key: "r2", label: "R²", value: stats.r2.toFixed(3) },
    { key: "p", label: "p-value", value: formatP(stats.p) },
    { key: "r", label: "Correlation (r)", value: stats.r.toFixed(3) },
    { key: "n", label: "Countries (n)", value: String(stats.n) },
  ];

  return (
    <dl className="stats-list">
      {toggles.map(({ key, label, value }) => (
        <div key={key}>
          <dt>
            <label className="chart-toggle">
              <input type="checkbox" checked={show[key]} onChange={() => onToggle(key)} />
              {label}
            </label>
          </dt>
          {value && show[key] && <dd>{value}</dd>}
        </div>
      ))}
    </dl>
  );
}
