//define ValueRange
export type ValueRange = {
    min: string;
    max: string;
  };
  
// for data passing between this file and App.tsx
  type Props = {
    range: ValueRange;
    step: number; // how much the arrows change the value
    unitLabel?: string; // what the numbers are in, e.g. "%"; left out for the index
    onChange: (range: ValueRange) => void;
    invalid: boolean;
  };

  export default function ValueFilter({
    range,
    step,
    unitLabel,
    onChange,
    invalid,
  }: Props) {
    return (
      <fieldset className="value-filter">
        <legend>Filter indicator{unitLabel && ` (${unitLabel})`}</legend>
  
        <div className="filter-controls">
          <label>
            <span className="visually-hidden">Minimum</span>
            <input
              type="number"
              step={step}
              placeholder="Minimum"
              value={range.min}
              aria-invalid={invalid}
              aria-describedby={invalid ? "filter-error" : undefined}
              onChange={(event) =>
                onChange({ ...range, min: event.target.value })
              }
            />
          </label>
  
          <span className="filter-separator" aria-hidden="true">
            —
          </span>
  
          <label>
            <span className="visually-hidden">Maximum</span>
            <input
              type="number"
              step={step}
              placeholder="Maximum"
              value={range.max}
              aria-invalid={invalid}
              aria-describedby={invalid ? "filter-error" : undefined}
              onChange={(event) =>
                onChange({ ...range, max: event.target.value })
              }
            />
          </label>
  
          <button
            type="button"
            className="filter-reset"
            onClick={() => onChange({ min: "", max: "" })}
          >
            Reset
          </button>
        </div>
  
        {invalid && (
          <p id="filter-error" role="alert">
            Minimum must be less than or equal to maximum.
          </p>
        )}
      </fieldset>
    );
  }