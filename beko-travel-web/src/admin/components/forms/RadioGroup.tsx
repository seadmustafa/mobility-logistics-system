import clsx from "clsx";
import type { ReactNode } from "react";

interface Props<V extends string> {
  name: string;
  legend: ReactNode;
  options: { value: V; label: ReactNode; icon?: ReactNode }[];
  value: V;
  onChange: (value: V) => void;
}

/** Segmented radio group (used for theme/language). Native radios keep it keyboard accessible. */
export function RadioGroup<V extends string>({ name, legend, options, value, onChange }: Props<V>) {
  return (
    <fieldset className="radio-group">
      <legend className="field-label">{legend}</legend>
      <div className="segmented">
        {options.map((o) => (
          <label key={o.value} className={clsx("segment", value === o.value && "segment-active")}>
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
            />
            {o.icon}
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
