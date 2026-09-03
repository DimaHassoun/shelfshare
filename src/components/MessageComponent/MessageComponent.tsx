import { Check, X } from "lucide-react";
import styles from "./MessageComponent.module.css";

type Props = {
	message: string;
	onClose: () => void;
};

export default function MessageComponent({ message, onClose }: Props) {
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
