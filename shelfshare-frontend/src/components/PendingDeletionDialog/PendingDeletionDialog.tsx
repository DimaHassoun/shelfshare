import { useState } from "react";
import { AlertTriangle } from "lucide-react";
import Modal from "../Modal/Modal.tsx";
import { useAppDispatch, useAppSelector } from "../../Store/hooks.ts";
import { cancelDeletion, logoutUser, selectAuthUser } from "../../Store/sliceAuth.ts";
import { getUiErrorMessage } from "../../api/http.ts";
import { notifyToast } from "../../utils/toastEvents.ts";

import styles from "./PendingDeletionDialog.module.css";

import { getDeletionDate, isGracePeriodOver, isPendingDeletion } from "../../utils/accountDeletion.ts";
import useAppConfig from "../../hooks/useAppConfig.ts";
import { formatDate } from "../../utils/formatDate.ts";

/** Shown on the login page when the account that just logged in is waiting to be deleted. */
export default function PendingDeletionDialog() {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectAuthUser);
  const [isBusy, setIsBusy] = useState(false);
  const { deletionGraceHours } = useAppConfig();
  if (!user || !isPendingDeletion(user)) return null;

  const isOver = isGracePeriodOver(user.deletionRequestedAt, deletionGraceHours);
  const deletionDate = getDeletionDate(user.deletionRequestedAt, deletionGraceHours);
  const dateText = deletionDate ? formatDate(deletionDate.toISOString()) : undefined;

  /** Restores the account. The route guard then moves the user into the app. */
  async function handleCancelDeletion() {
    if (isBusy) return;
    setIsBusy(true);
    try {
      await dispatch(cancelDeletion()).unwrap();
      notifyToast("Account deletion cancelled. Welcome back!");
    } catch (error) {
      notifyToast(getUiErrorMessage(error), "error");
    } finally {
      setIsBusy(false);
    }
  }

  /** Ends the session on the server too, so nothing stays logged in. */
  async function handleKeepDeletion() {
    if (isBusy) return;
    await dispatch(logoutUser());
  }

  return (
    <Modal
      onClose={handleKeepDeletion}
      size="compact"
      role="alertdialog"
      panelClassName={styles.dialog}
      ariaLabelledBy="pending-deletion-title"
      ariaDescribedBy="pending-deletion-text"
    >
      <span className={styles.icon}><AlertTriangle size={19} /></span>
      <h2 id="pending-deletion-title">Account deletion is pending</h2>
      <p id="pending-deletion-text">
        {isOver
          ? "The grace period is over. Your account is being deleted and can no longer be restored."
          : dateText
            ? `Your account is hidden and will be permanently deleted on ${dateText}. Do you want to cancel the deletion and log in?`
            : "Your account is hidden and will be permanently deleted soon. Do you want to cancel the deletion and log in?"}
      </p>
      <div className={styles.actions}>
        <button type="button" className={styles.keepButton} onClick={handleKeepDeletion} disabled={isBusy}>
          {isOver ? "OK" : "Keep deletion scheduled"}
        </button>
        {!isOver && (
          <button type="button" className={styles.cancelButton} onClick={handleCancelDeletion} disabled={isBusy}>
            Cancel deletion
          </button>
        )}
      </div>
    </Modal>
  );
}