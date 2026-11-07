//imports
import { useState, type FormEvent } from "react";
//types
import type { Shelf } from "../../types/shelf.ts";
//styles
import styles from "./AddOrEditShelf.module.css";
import ConfirmationMessage from "../ConfirmationMessage/ConfirmationMessage.tsx";

// props type definition
type Props = { shelf?: Shelf; initialName?: string; onSave: (name: string) => void; onCancel: () => void };

export default function AddOrEditShelf({ shelf, initialName, onSave, onCancel }: Props) {
	const [name, setName] = useState(shelf?.name ?? initialName ?? "");
	const [isConfirmationMessage, setIsConfirmationMessage] = useState(false);

	function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (name.trim()) setIsConfirmationMessage(true);
	}

	if (isConfirmationMessage) {
		return ( 
			<ConfirmationMessage
				actionType="inform&confirmation"
				message= {shelf ? `Editing shelf "${shelf.name}"` :`Creating new shelf "${name.trim()}"`}
				confirmationMessage={shelf ? `Do you want to change shelf name from "${shelf.name} to "${name.trim()}"?` 
					:`Do you want to create a new shelf called "${name.trim()}"?`}
				confirmLabel={shelf ? "Editing Shelf": "Creating new shelf"}
				cancelLabel="Cancel"
				affirmationMessage={shelf ? "The shelf was updated successfully!!!": "New Shelf was created successfully!!!"}
				onConfirm={() => {
					const trimmedName = name.trim();
					if (trimmedName) onSave(trimmedName);
					setIsConfirmationMessage(false);
				}}
				onCancel={() => {setIsConfirmationMessage(false);}}
			/>
		)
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
			<input id="shelf-name" className={styles.input} value={name} onChange={(event) => setName(event.target.value)} autoFocus required />
			{/*Buttons/Actions */}
			<div className={styles.actions}>
				<button type="button" className={styles.cancelButton} onClick={onCancel}>Cancel</button>
				<button type="submit" className={styles.saveButton}>{shelf ? "Edit" : "Add"}</button>
			</div>
		</form>
	);
}
