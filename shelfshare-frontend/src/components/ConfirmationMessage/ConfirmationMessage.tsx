
//imports
import { AlertTriangle, CheckCircle2, X, TriangleAlertIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
//styles
import styles from "./ConfirmationMessage.module.css";

const AFFIRMATION_DURATION_MS = 3000;

// Props type definition
type Props = {
  actionType: "Danger" | "inform&confirmation" ; // Type of action being confirmed for icon display danger like delete will be in red
  message: string; // The main message for the confirmation dialog
  confirmationMessage?: string; // Optional additional message for confirmation
  confirmLabel?: string; // Label for the confirm button
  cancelLabel?: string; // Label for the cancel button
  onConfirm: () => void; // Callback function to execute when the user confirms the action
  affirmationMessage?: string; // Optional message to display after the action is confirmed
  onCancel: () => void; // Callback function to execute when the user cancels the action
};

export default function ConfirmationMessage({
  actionType,
  message,
  confirmationMessage = "Are you sure you want to continue?",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  onConfirm,
  affirmationMessage = "Action completed successfully.",
  onCancel,
}: Props) {

  const [isConfirmed, setIsConfirmed] = useState(false);
  // Ref to track if the completion callback has already been called
  const hasCompleted = useRef(false);

  function handleConfirm() {
    setIsConfirmed(true);
  }

  const handleComplete = useCallback(() => {
    if (hasCompleted.current) return;
    hasCompleted.current = true;
    onConfirm();
  }, [onConfirm, onCancel]);

  useEffect(() => {
    if (!isConfirmed) return;

    const timeout = window.setTimeout(handleComplete, AFFIRMATION_DURATION_MS);
    return () => window.clearTimeout(timeout);
  }, [isConfirmed, handleComplete]);

  function handleBackdropMouseDown() {
    if (!isConfirmed) onCancel();
  }

  return (
    <div className={styles.backdrop} role="presentation" onMouseDown={handleBackdropMouseDown}>
      <section className={styles.dialog} role="alertdialog" aria-modal="true" aria-labelledby="confirmation-title" onMouseDown={(event) => event.stopPropagation()}>
        {isConfirmed ? (
          <>
            <div className={styles.heading}>
              <span className={styles.successIcon}><CheckCircle2 size={19} /></span>
            </div>
            <h2 id="confirmation-title">Completed</h2>
            <p role="status">{affirmationMessage}</p>
            <div className={styles.actions}>
              <button type="button" className={styles.successButton} onClick={handleComplete}>Done</button>
            </div>
          </>
        ) : (
          <>
            <div className={styles.heading}>
              {actionType === "Danger" ? (
                <span className={styles.deleteIcon}><AlertTriangle size={19} /></span>
              ) : (
                <span className={styles.editAddIcon}><TriangleAlertIcon size={19} /></span>
              )}
              <button type="button" className={styles.closeButton} onClick={onCancel} aria-label="Close confirmation"><X size={17} /></button>
            </div>
            <h2 id="confirmation-title">{message}</h2>
            <p>{confirmationMessage}</p>
            <div className={styles.actions}>
              <button type="button" className={styles.cancelButton} onClick={onCancel}>{cancelLabel}</button>
              {actionType === "Danger" ? 
              (<button type="button" className={styles.confirmButtonDelete} onClick={handleConfirm}>{confirmLabel}</button>) 
              : (<button type="button" className={styles.confirmButtonEditAdd} onClick={handleConfirm}>{confirmLabel}</button>)}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
