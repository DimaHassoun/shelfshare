import type { ChangeEvent, ReactNode } from "react";
import styles from "./SharedDetailRow.module.css";

/** Privacy state, display value, and optional controls for one profile detail. */
type Props = {
  label: string;
  isShared: boolean;
  value?: string | null;
  valueLabel?: string;
  description?: string;
  onChange?: (value: string) => void;
  icon?: ReactNode;
  action?: ReactNode;
  showStatus?: boolean;
};

/** Displays a profile detail with its sharing status and optional editable value/action. */
export default function SharedDetailRow({
  label,
  isShared,
  value,
  valueLabel,
  description,
  onChange,
  icon,
  action,
  showStatus = true,
}: Props) {
  // Only expose the value when sharing is enabled and there is content to display.
  const hasValue = isShared && Boolean(value?.trim());

  /** Forward input edits as a string to the owning profile form. */
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    onChange?.(event.target.value);
  }

  return (
    <div className={`${styles.row} ${isShared ? styles.shared : styles.private}`}>
      {icon}
      <div className={styles.content}>
        <strong>{label}</strong>
        {description && <p>{description}</p>}
        {hasValue && (
          <label className={styles.valueLabel}>
            {valueLabel && <span>{valueLabel}</span>}
            <span className={styles.inputRow}>
              <input value={value ?? ""} onChange={onChange ? handleChange : undefined} readOnly={!onChange} />
              {action}
            </span>
          </label>
        )}
        {!hasValue && action}
      </div>
      {showStatus && <span className={styles.status}>{isShared ? "Shared" : "Private"}</span>}
    </div>
  );
}
