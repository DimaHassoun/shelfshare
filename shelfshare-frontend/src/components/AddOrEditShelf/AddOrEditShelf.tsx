//imports
import { useState, type FormEvent } from "react";
//types
import type { Shelf } from "../../types/shelf.ts";
import { notifyToast } from "../../utils/toastEvents.ts";
//styles
import styles from "./AddOrEditShelf.module.css";

// props type definition
type Props = { shelf?: Shelf; onSave: (name: string) => void; onCancel: () => void };

export default function AddOrEditShelf({ shelf, onSave, onCancel }: Props) {
	const [name, setName] = useState(shelf?.name ?? "");

	function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const trimmedName = name.trim();
		if (!trimmedName) return;
		onSave(trimmedName);
		notifyToast(shelf ? "Shelf updated." : "Shelf created.");
	}

	return (
		<form className={styles.form} onSubmit={handleSubmit}>

			<div className={styles.heading}>
				{/*Title */}
				<div>
					<p className={styles.eyebrow}>Your library</p>
					<h2>{shelf ? "Edit shelf" : "Create a shelf"}</h2>
				</div>
				<button type="button" className={styles.closeButton} onClick={onCancel} aria-label="Close">X</button>
			</div>
			{/*Shelf */}
			<label className={styles.label} htmlFor="shelf-name">Shelf name</label>
			<input id="shelf-name" className={styles.input} value={name} maxLength={50} onChange={(event) => setName(event.target.value)} autoFocus required />
			{/*Buttons/Actions */}
			<div className={styles.actions}>
				<button type="button" className={styles.cancelButton} onClick={onCancel}>Cancel</button>
				<button type="submit" className={styles.saveButton}>{shelf ? "Save" : "Add"}</button>
			</div>
		</form>
	);
}
