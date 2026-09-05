import { useState, type FormEvent } from "react";
import type { Shelf } from "../../types/shelf.ts";
import styles from "./AddOrEditShelf.module.css";

type Props = { shelf?: Shelf; initialName?: string; onSave: (name: string) => void; onCancel: () => void };

export default function AddOrEditShelf({ shelf, initialName, onSave, onCancel }: Props) {
	const [name, setName] = useState(shelf?.name ?? initialName ?? "");

	function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const trimmedName = name.trim();
		if (trimmedName) onSave(trimmedName);
	}

	return (
		<form className={styles.form} onSubmit={handleSubmit}>
			<div className={styles.heading}>
				<div><p className={styles.eyebrow}>Your library</p><h2>{shelf ? "Edit shelf" : "Create a shelf"}</h2></div>
				<button type="button" className={styles.closeButton} onClick={onCancel} aria-label="Close">X</button>
			</div>
			<label className={styles.label} htmlFor="shelf-name">Shelf name</label>
			<input id="shelf-name" className={styles.input} value={name} onChange={(event) => setName(event.target.value)} autoFocus required />
			<div className={styles.actions}>
				<button type="button" className={styles.cancelButton} onClick={onCancel}>Cancel</button>
				<button type="submit" className={styles.saveButton}>{shelf ? "Edit" : "Add"}</button>
			</div>
		</form>
	);
}
