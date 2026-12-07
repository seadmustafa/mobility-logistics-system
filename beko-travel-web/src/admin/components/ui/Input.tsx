import clsx from "clsx";
import type { InputHTMLAttributes, ReactNode, Ref } from "react";
import { describedBy } from "./describedBy";
import { Field } from "./Field";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: ReactNode;
  error?: string;
  hint?: ReactNode;
  ref?: Ref<HTMLInputElement>;
}

export function Input({ id, label, error, hint, required, className, ref, ...rest }: InputProps) {
  return (
    <Field id={id} label={label} error={error} hint={hint} required={required}>
      <input
        id={id}
        ref={ref}
        className={clsx("input", error && "input-invalid", className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        aria-required={required || undefined}
        {...rest}
      />
    </Field>
  );
}

/** Thin wrapper over the native date picker: accessible, localized by the browser, mobile friendly. */
export function DatePicker(props: Omit<InputProps, "type">) {
  return <Input type="date" {...props} />;
}
