
//imports
import { AlertTriangle, X } from "lucide-react";
//styles
import styles from "./ConfirmationMessage.module.css";
import Modal from "../Modal/Modal.tsx";

// Props type definition
type Props = {
  variant: "danger" | "default";
  message: string; // The main message for the confirmation dialog
  confirmationMessage?: string; // Optional additional message for confirmation
  confirmLabel?: string; // Label for the confirm button
  cancelLabel?: string; // Label for the cancel button
  onConfirm: () => void; // Callback function to execute when the user confirms the action
  onCancel: () => void; // Callback function to execute when the user cancels the action
};

export default function ConfirmationMessage({
  variant,
  message,
  confirmationMessage = "Are you sure you want to continue?",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  onConfirm,
  onCancel,
}: Props) {
  return (
    <Modal
      onClose={onCancel}
      size="small"
      role="alertdialog"
      ariaLabelledBy="confirmation-title"
      panelClassName={styles.dialog}
      layer="nested"
      ariaDescribedBy="confirmation-message"
    >
      <div className={styles.heading}>
        {variant === "danger" && <span className={styles.deleteIcon}><AlertTriangle size={19} /></span>}
        <button type="button" className={styles.closeButton} onClick={onCancel} aria-label="Close confirmation"><X size={17} /></button>
      </div>
      <h2 id="confirmation-title">{message}</h2>
      <p id="confirmation-message">{confirmationMessage}</p>
      <div className={styles.actions}>
        <button type="button" className={styles.cancelButton} onClick={onCancel}>{cancelLabel}</button>
        <button
          type="button"
          className={variant === "danger" ? styles.confirmButtonDelete : styles.confirmButtonDefault}
          onClick={onConfirm}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
