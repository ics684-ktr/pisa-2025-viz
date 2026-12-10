export type Toggle = {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
};

export default function ChartToggles({ toggles }: { toggles: Toggle[] }) {
  return (
    <div className="stats-list" role="group" aria-label="Chart options">
      {toggles.map(({ label, checked, onChange, disabled }) => (
        <div key={label}>
          <label className="chart-toggle">
            <input
              type="checkbox"
              checked={checked}
              disabled={disabled}
              onChange={e => onChange(e.target.checked)}
            />
            {label}
          </label>
        </div>
      ))}
    </div>
  );
}
