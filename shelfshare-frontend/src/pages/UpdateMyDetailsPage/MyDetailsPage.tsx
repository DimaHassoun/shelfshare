import { useState, type FormEvent } from "react";
import { ArrowLeft, Pencil, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { selectUserById, updateUser } from "../../Store/sliceUsers.ts";
import { useAppDispatch, useAppSelector, useCurrentUserId } from "../../Store/hooks.ts";
import styles from "./MyDetailsPage.module.css";
import Modal from "../../components/Modal/Modal.tsx";
import { getUsernameError } from "../../types/users.ts";
import { notifyToast } from "../../utils/toastEvents.ts";

type EditableField = "Fname" | "Lname" | "mail" | "username";

/** Displays the signed-in user's account details and allows individual fields to be edited. */
export default function MyDetailsPage() {
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    // Load the demo user's account details from the Redux store.
    const currentUserId = useCurrentUserId();
    const profile = useAppSelector((state) => selectUserById(state, currentUserId));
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
        if (!editingField) return;
        const value = draftValue.trim();
        if (!value) {
            notifyToast(`${fieldLabels[editingField]} is required`, "error");
            return;
        }
        if (editingField === "username") {
            const error = getUsernameError(value);

            if (error) {
                notifyToast(error, "error");
                return;
            }
        }
        dispatch(updateUser({ userId: currentUserId, changes: { [editingField]: draftValue.trim() } }));
        closeEditor();
    }

    return (
        <main className={styles.page}>
            <button type="button" className={styles.backButton} onClick={() => navigate("/library")}><ArrowLeft size={16} /> Back to my library</button>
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
            {editingField && <Modal onClose={closeEditor} size="compact" panelClassName={styles.dialog} ariaLabelledBy="edit-detail-title">
                <div className={styles.dialogHeading}>
                    <div><p className={styles.eyebrow}>Account details</p><h2 id="edit-detail-title">Edit {fieldLabels[editingField]}</h2></div>
                    <button type="button" className={styles.closeButton} onClick={closeEditor} aria-label="Close"><X size={17} /></button>
                </div>
                <form onSubmit={saveField}>
                    <label className={styles.dialogLabel} htmlFor="detail-value">{fieldLabels[editingField]}</label>
                    <input id="detail-value" className={styles.dialogInput} type={editingField === "mail" ? "email" : "text"} value={draftValue}
                        maxLength={
                            editingField === "username" ? 30
                                : editingField === "mail" ? 254 : 50
                        } onChange={(event) => setDraftValue(event.target.value)} required autoFocus />
                    <div className={styles.dialogActions}>
                        <button type="button" className={styles.cancelButton} onClick={closeEditor}>Cancel</button>
                        <button type="submit" className={styles.saveButton}>Save</button>
                    </div>
                </form>
            </Modal>}
        </main>
    );
}