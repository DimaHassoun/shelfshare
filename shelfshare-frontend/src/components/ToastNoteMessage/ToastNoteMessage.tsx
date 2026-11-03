import { Check, X } from "lucide-react";
//styles
import styles from "./ToastNoteMessage.module.css";

//props type definition
type Props = {
	message: string;
	onClose: () => void;
};

/* ToastNoteMessage component displays a temporary notification message with a check icon and a close button.
 * Props:
 * - message: The notification message to display.
 * - onClose: A callback function to handle closing the notification. */
export default function ToastNoteMessage({ message, onClose }: Props) {
	return (
		<div className={styles.message} role="status" aria-live="polite">
			<span className={styles.icon}><Check size={15} /></span>
			<span>{message}</span>
			<button type="button" className={styles.closeButton} onClick={onClose} aria-label="Dismiss message">
				<X size={15} />
			</button>
		</div>
	);
}
