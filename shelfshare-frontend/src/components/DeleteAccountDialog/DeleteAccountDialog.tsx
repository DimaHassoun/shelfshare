import { useState, type FormEvent } from "react";
import { Trash2, X } from "lucide-react";
import Modal from "../Modal/Modal.tsx";
import useAppConfig from "../../hooks/useAppConfig.ts";
import { formatGracePeriod } from "../../utils/accountDeletion.ts";
import styles from "./DeleteAccountDialog.module.css";

/** onConfirm may reject with an Error whose message is safe to show: it is displayed inline. */
type Props = {
  onConfirm: (password: string) => Promise<void>;
  onCancel: () => void;
};

export default function DeleteAccountDialog({ onConfirm, onCancel }: Props) {
  const gracePeriod = formatGracePeriod(useAppConfig().deletionGraceHours);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isDeleting) return;
    if (!password) {
      setError("Enter your password.");
      return;
    }
    setError("");
    setIsDeleting(true);
    try {
      await onConfirm(password);
    } catch (confirmError) {
      setError(confirmError instanceof Error ? confirmError.message : "Something went wrong on our side.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <Modal ariaDescribedBy="delete-account-warning" onClose={onCancel} size="compact" panelClassName={styles.dialog} ariaLabelledBy="delete-account-title">
      <form onSubmit={handleSubmit}>
        <div className={styles.heading}>
          <span className={styles.icon}><Trash2 size={19} /></span>
          <button type="button" className={styles.closeButton} onClick={onCancel} aria-label="Close">
            <X size={17} />
          </button>
        </div>
        <h2 id="delete-account-title">Delete your account?</h2>
        <p id="delete-account-warning" >
          Your account is hidden right away and permanently deleted after {gracePeriod}, together with
          your shelves, books and profile. You can cancel at any time before then.
        </p>
        <label className={styles.label} htmlFor="delete-account-password">Confirm with your password</label>
        <input
          id="delete-account-password"
          className={styles.input}
          type="password"
          autoComplete="current-password"
          maxLength={128}
          value={password}
          disabled={isDeleting}
          onChange={(event) => { setPassword(event.target.value); if (error) setError(""); }}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "delete-account-error" : undefined}
          autoFocus
        />
        {error && <p id="delete-account-error" className={styles.error} role="alert">{error}</p>}
        <div className={styles.actions}>
          <button type="button" className={styles.cancelButton} onClick={onCancel} disabled={isDeleting}>Cancel</button>
          <button type="submit" className={styles.deleteButton} disabled={isDeleting}>Delete my account</button>
        </div>
      </form>
    </Modal>
  );
}