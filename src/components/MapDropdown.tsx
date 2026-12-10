import { useId, type ReactNode } from "react";

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  hint?: string; // a line under the dropdown
  info?: ReactNode; // an <InfoTip> after the label
  children: ReactNode; // the <option>s and <optgroup>s
};

export default function MapDropdown({ label, value, onChange, disabled, hint, info, children }: Props) {
  const hintId = useId();
  const nameId = useId();
  const selectId = useId();

  return (
    <div className="map-dropdown">
      {/* htmlFor, or the label would control the first form element inside it: the tip's button. */}
      <label htmlFor={selectId}>
        {/* The dropdown is named by the label text alone, so the tip isn't read out as part of its name. */}
        <span className="map-dropdown__name">
          <span id={nameId}>{label}</span>
          {info}
        </span>
        <select
          id={selectId}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-labelledby={nameId}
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
