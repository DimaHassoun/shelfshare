import { AlertTriangle, Check, X } from "lucide-react";
//styles
import styles from "./ToastNoteMessage.module.css";

/** Message content, dismissal callback, and visual/accessibility severity. */
type Props = {
	message: string;
	onClose: () => void;
	actionType?: "confirm" | "error";
};

/**
 * Displays a compact notification for a completed action or an error.
 * It is used by ToastViewport for app-wide events and directly by local flows that
 * need to own their notification lifecycle.
 */
export default function ToastNoteMessage({ message, onClose, actionType = "confirm" }: Props) {
	const isError = actionType === "error";
	return (
		<div className={`${styles.message} ${isError ? styles.error : ""}`} role={isError ? "alert" : "status"} aria-live={isError ? "assertive" : "polite"}>
			<span className={styles.icon}>{isError ? <AlertTriangle size={15} /> : <Check size={15} />}</span>
			<span>{message}</span>
			<button type="button" className={styles.closeButton} onClick={onClose} aria-label="Dismiss message">
				<X size={15} />
			</button>
		</div>
	);
}
