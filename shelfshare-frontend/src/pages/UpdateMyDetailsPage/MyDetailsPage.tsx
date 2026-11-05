import { useState, type FormEvent } from "react";
import { useDispatch, useSelector } from "react-redux";
import { ArrowLeft, Pencil, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { user } from "../../types/users.ts";
import type { UserIdBrand } from "../../types/brand.ts";
import { updateUser } from "../../Store/sliceUsers.ts";
import styles from "./MyDetailsPage.module.css";

type EditableField = "Fname" | "Lname" | "mail" | "username";

/** Displays the signed-in user's account details and allows individual fields to be edited. */
export default function MyDetailsPage() {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    // Load the demo user's account details from the Redux store.
    const profile = useSelector((state: any) => state.users.mockUsers.find((entry: user) => entry.id === "1")) as user | undefined;
    const [editingField, setEditingField] = useState<EditableField | null>(null);
    const [draftValue, setDraftValue] = useState("");

    const fieldLabels: Record<EditableField, string> = { Fname: "First name", Lname: "Last name", mail: "Email", username: "Username" };

    // Open the editor with the current value of the selected account field.
    function openEditor(field: EditableField) {
        setEditingField(field);
        setDraftValue(profile?.[field] ?? "");
    }

    function closeEditor() {
        setEditingField(null);
        setDraftValue("");
    }

    // Ignore blank values and save a trimmed field value to the user's account.
    function saveField(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!editingField || !draftValue.trim()) return;
        dispatch(updateUser({ userId: "1" as UserIdBrand, changes: { [editingField]: draftValue.trim() } }));
        closeEditor();
    }

    return (
        <main className={styles.page}>
            <button type="button" className={styles.backButton} onClick={() => navigate("/")}><ArrowLeft size={16} /> Back to my library</button>
            <section className={styles.card}>
                <p className={styles.eyebrow}>Account details</p>
                <h1>My details</h1>
                <p>Keep your account details current.</p>
                {/* Account values are read-only here; use Edit to open the focused editor. */}
                <div className={styles.fields}>
                    {(["Fname", "Lname", "mail", "username"] as EditableField[]).map((field) => (
                        <div className={styles.fieldRow} key={field}>
                            <label htmlFor={field}>{fieldLabels[field]}</label>
                            <div className={styles.inputAction}>
                                <input id={field} value={profile?.[field] ?? ""} readOnly />
                                <button type="button" className={styles.editButton} onClick={() => openEditor(field)} aria-label={`Edit ${fieldLabels[field]}`}>
                                    <Pencil size={14} /> Edit
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </section>
            {/* Render the dialog only while a field is selected for editing. */}
            {editingField && <div className={styles.backdrop} role="presentation">
                <section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="edit-detail-title">
                    <div className={styles.dialogHeading}>
                        <div><p className={styles.eyebrow}>Account details</p><h2 id="edit-detail-title">Edit {fieldLabels[editingField]}</h2></div>
                        <button type="button" className={styles.closeButton} onClick={closeEditor} aria-label="Close"><X size={17} /></button>
                    </div>
                    <form onSubmit={saveField}>
                        <label className={styles.dialogLabel} htmlFor="detail-value">{fieldLabels[editingField]}</label>
                        <input id="detail-value" className={styles.dialogInput} type={editingField === "mail" ? "email" : "text"} value={draftValue} onChange={(event) => setDraftValue(event.target.value)} required autoFocus />
                        <div className={styles.dialogActions}>
                            <button type="button" className={styles.cancelButton} onClick={closeEditor}>Cancel</button>
                            <button type="submit" className={styles.saveButton}>Edit</button>
                        </div>
                    </form>
                </section>
            </div>}
        </main>
    );
}