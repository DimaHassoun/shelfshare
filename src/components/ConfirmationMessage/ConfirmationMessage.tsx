import { AlertTriangle, X } from "lucide-react";
import styles from "./ConfirmationMessage.module.css";

type Props = {
  message: string;
  confirmationMessage?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
};

export default function ConfirmationMessage({
  message,
  confirmationMessage = "Are you sure you want to continue?",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  onConfirm,
  onCancel,
}: Props) {
  return (
    <div className={styles.backdrop} role="presentation" onMouseDown={onCancel}>
      <section className={styles.dialog} role="alertdialog" aria-modal="true" aria-labelledby="confirmation-title" onMouseDown={(event) => event.stopPropagation()}>
        <div className={styles.heading}>
          <span className={styles.icon}><AlertTriangle size={19} /></span>
          <button type="button" className={styles.closeButton} onClick={onCancel} aria-label="Close confirmation"><X size={17} /></button>
        </div>
        <h2 id="confirmation-title">{message}</h2>
        <p>{confirmationMessage}</p>
        <div className={styles.actions}>
          <button type="button" className={styles.cancelButton} onClick={onCancel}>{cancelLabel}</button>
          <button type="button" className={styles.confirmButton} onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </section>
    </div>
  );
}
