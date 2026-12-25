//imports
import { useState, type FormEvent } from "react";
//types
import type { Shelf } from "../../types/shelf.ts";
//styles
import styles from "./AddOrEditShelf.module.css";

/**
 * onSave may reject with an Error whose message is safe to show:
 * this form displays it inline under the input and does not rethrow it.
 */
type Props = { shelf?: Shelf; onSave: (name: string) => Promise<void> | void; onCancel: () => void };

export default function AddOrEditShelf({ shelf, onSave, onCancel }: Props) {
	const [name, setName] = useState(shelf?.name ?? "");
	const [isSaving, setIsSaving] = useState(false);
	const [error, setError] = useState("");

	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (isSaving) return;
		const trimmedName = name.trim();
		if (!trimmedName) {
			setError("Enter a shelf name.");
			return;
		}
		setError("");
		setIsSaving(true);
		try {
			await onSave(trimmedName);
		} catch (saveError) {
			setError(saveError instanceof Error ? saveError.message : "Couldn't save the shelf. Please try again.");
		} finally {
			setIsSaving(false);
		}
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
			<input
				dir="auto"
				id="shelf-name"
				className={styles.input}
				value={name}
				maxLength={50}
				disabled={isSaving}
				onChange={(event) => { setName(event.target.value); if (error) setError(""); }}
				aria-invalid={error ? true : undefined}
				aria-describedby={error ? "shelf-name-error" : undefined}
				autoFocus
				required
			/>
			{error && <p id="shelf-name-error" className={styles.formError} role="alert">{error}</p>}
			{/*Buttons/Actions */}
			<div className={styles.actions}>
				<button type="button" className={styles.cancelButton} disabled={isSaving} onClick={onCancel}>Cancel</button>
				<button type="submit" className={styles.saveButton} disabled={isSaving}>{shelf ? "Save" : "Add"}</button>
			</div>
		</form>
	);
}