import { useId, type ReactNode } from "react";

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  hint?: string; // a line under the dropdown
  children: ReactNode; // the <option>s and <optgroup>s
};

export default function MapDropdown({ label, value, onChange, disabled, hint, children }: Props) {
  const hintId = useId();

  return (
    <div className="map-dropdown">
      <label>
        {label}
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-describedby={hint ? hintId : undefined}
          disabled={disabled}
        >
          {children}
        </select>
      </label>
      {hint && <p id={hintId} className="map-dropdown-hint">{hint}</p>}
    </div>
  );
}
