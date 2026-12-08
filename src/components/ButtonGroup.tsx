import { useId } from "react";

type Props = {
  label: string; // read by screen readers, not shown
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
};

/* A row of buttons where exactly one is chosen. They're radio buttons underneath, so the arrow keys
move between them. */
export default function ButtonGroup({ label, options, value, onChange, disabled }: Props) {
  const name = useId();

  return (
    <fieldset className="button-group" disabled={disabled}>
      <legend className="visually-hidden">{label}</legend>
      {options.map((option) => (
        <label key={option.value}>
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}
