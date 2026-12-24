import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import styles from "../../pages/LoginSignupPage/LoginSignup.module.css";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  hint?: string;
  /** A control placed inside the input area, for example "Show". */
  action?: ReactNode;
};

/** A labelled input whose hint and error are linked to it for screen readers. */
export default function FormField({ label, error, hint, action, ...inputProps }: Props) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(" ") || undefined;
  const input = <input {...inputProps} id={id} aria-invalid={error ? true : undefined} aria-describedby={describedBy} />;

  return (
    <div className={styles.fieldLabel}>
      <label htmlFor={id}>{label}</label>
      {action ? <span className={styles.passwordField}>{input}{action}</span> : input}
      {hint && <span id={hintId} className={styles.hint}>{hint}</span>}
      {error && <span id={errorId} className={styles.errorMessage} role="alert">{error}</span>}
    </div>
  );
}