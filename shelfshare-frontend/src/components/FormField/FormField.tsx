import type { InputHTMLAttributes, ReactNode } from "react";
import Field from "./Field.tsx";
import styles from "./FormField.module.css";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  hint?: string;
  /** A control placed inside the input area, for example "Show". */
  action?: ReactNode;
  fieldClassName?: string;
};

/** A labelled input built on Field. */
export default function FormField({ label, error, hint, action, fieldClassName, ...inputProps }: Props) {
  return (
    <Field label={label} error={error} hint={hint} className={fieldClassName}>
      {(control) => action
        ? <span className={styles.withAction}><input {...inputProps} {...control} />{action}</span>
        : <input {...inputProps} {...control} />}
    </Field>
  );
}