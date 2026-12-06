import { useState, type FormEvent } from "react";
import { ArrowLeft, Check, Pencil, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { selectUserById, updateUser } from "../../Store/sliceUsers.ts";
import { useAppDispatch, useAppSelector, useCurrentUserId } from "../../Store/hooks.ts";
import styles from "./MyDetailsPage.module.css";
import UpdateUploadImage from "../../components/UpdateOrUploadImage/UpdateUploadImage.tsx";
import { getUsernameError } from "../../types/users.ts";
import { notifyToast } from "../../utils/toastEvents.ts";
import { DEFAULT_PROFILE_IMAGE } from "../../constants/images.ts";

/**
 * One settings page with two independent sections:
 * 1. Account details (username, first name, last name), saved with its own button.
 * 2. Edit profile (bio and photo), saved with its own button.
 * Account deletion is shown but disabled until the backend supports it (SEC-16).
 */
export default function MyDetailsPage() {
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const currentUserId = useCurrentUserId();
    const profile = useAppSelector((state) => selectUserById(state, currentUserId));
    // Used only to reject a username that another mock user already has.
    const allUsers = useAppSelector((state) => state.users.mockUsers);

    // Account section drafts.
    const [username, setUsername] = useState(profile?.username ?? "");
    const [firstName, setFirstName] = useState(profile?.Fname ?? "");
    const [lastName, setLastName] = useState(profile?.Lname ?? "");
    const [accountError, setAccountError] = useState("");

    // Profile section drafts.
    const [bio, setBio] = useState(profile?.bio ?? "");
    const [image, setImage] = useState(profile?.image || DEFAULT_PROFILE_IMAGE);
    const [isImageEditorOpen, setIsImageEditorOpen] = useState(false);

    const isAccountChanged = username.trim().toLowerCase() !== (profile?.username ?? "")
        || firstName.trim() !== (profile?.Fname ?? "")
        || lastName.trim() !== (profile?.Lname ?? "");
    const isProfileChanged = bio !== (profile?.bio ?? "")
        || image !== (profile?.image || DEFAULT_PROFILE_IMAGE);

    /** Validates the three account fields, then saves them together. */
    function saveAccount(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const nextUsername = username.trim().toLowerCase();
        const nextFirstName = firstName.trim();
        const nextLastName = lastName.trim();

        if (!nextFirstName) return setAccountError("First name is required.");
        if (!nextLastName) return setAccountError("Last name is required.");
        const usernameError = getUsernameError(nextUsername);
        if (usernameError) return setAccountError(usernameError);
        if (allUsers.some((user) => user.username === nextUsername && user.id !== currentUserId)) {
            return setAccountError("This username is already taken.");
        }

        setAccountError("");
        // TODO(SEC-15): the username change stays on the mock store until the backend has a
        // protected endpoint (current password, verification, rate limit).
        dispatch(updateUser({
            userId: currentUserId,
            changes: { username: nextUsername, Fname: nextFirstName, Lname: nextLastName },
        }));
        setUsername(nextUsername);
        setFirstName(nextFirstName);
        setLastName(nextLastName);
        notifyToast("Account details updated successfully.");
    }

    /** Saves the bio and the photo with one button. */
    function saveProfile() {
        dispatch(updateUser({ userId: currentUserId, changes: { bio: bio.trim(), image } }));
        setBio(bio.trim());
        notifyToast("Profile updated successfully.");
    }

    return (
        <main className={styles.page}>
            <button type="button" className={styles.backButton} onClick={() => navigate("/library")}>
                <ArrowLeft size={16} /> Back to my library
            </button>

            {/* Section 1: account details */}
            <section className={styles.card}>
                <p className={styles.eyebrow}>Account details</p>
                <h1>My details</h1>
                <p className={styles.lead}>Keep your account details current.</p>
                <form className={styles.fields} onSubmit={saveAccount}>
                    <div className={styles.fieldRow}>
                        <label htmlFor="username">Username</label>
                        <input id="username" className={styles.input} value={username} maxLength={30}
                            autoComplete="username" onChange={(event) => { setUsername(event.target.value); setAccountError(""); }} required />
                    </div>
                    <div className={styles.twoFields}>
                        <div className={styles.fieldRow}>
                            <label htmlFor="firstName">First name</label>
                            <input id="firstName" className={styles.input} value={firstName} maxLength={50}
                                autoComplete="given-name" onChange={(event) => { setFirstName(event.target.value); setAccountError(""); }} required />
                        </div>
                        <div className={styles.fieldRow}>
                            <label htmlFor="lastName">Last name</label>
                            <input id="lastName" className={styles.input} value={lastName} maxLength={50}
                                autoComplete="family-name" onChange={(event) => { setLastName(event.target.value); setAccountError(""); }} required />
                        </div>
                    </div>
                    {accountError && <p className={styles.formError} role="alert">{accountError}</p>}
                    <div className={styles.sectionActions}>
                        <button type="submit" className={styles.saveButton} disabled={!isAccountChanged}>
                            <Check size={15} /> Save account details
                        </button>
                    </div>
                </form>
            </section>

            {/* Section 2: bio and photo */}
            <section className={styles.card}>
                <p className={styles.eyebrow}>Your profile</p>
                <h2>Edit profile</h2>
                <div className={styles.photoRow}>
                    <img className={styles.photo} src={image} alt="Profile preview" />
                    <div className={styles.photoActions}>
                        <button type="button" className={styles.secondaryButton} onClick={() => setIsImageEditorOpen(true)}>
                            <Pencil size={14} /> Change photo
                        </button>
                        <button type="button" className={styles.dangerLink} onClick={() => setImage(DEFAULT_PROFILE_IMAGE)}
                            disabled={image === DEFAULT_PROFILE_IMAGE}>
                            <Trash2 size={14} /> Delete photo
                        </button>
                    </div>
                </div>
                <div className={styles.fieldRow}>
                    <label htmlFor="bio">Bio</label>
                    <textarea id="bio" className={styles.textarea} value={bio} maxLength={500} rows={5}
                        placeholder="Tell readers a little about you" onChange={(event) => setBio(event.target.value)} />
                </div>
                <div className={styles.sectionActions}>
                    <button type="button" className={styles.saveButton} onClick={saveProfile} disabled={!isProfileChanged}>
                        <Check size={15} /> Save profile
                    </button>
                </div>
            </section>

            {/* Section 3: delete account (disabled until SEC-16 exists on the backend) */}
            <section className={`${styles.card} ${styles.dangerCard}`}>
                <p className={styles.eyebrow}>Danger zone</p>
                <h2>Delete account</h2>
                <p className={styles.lead}>Deleting your account removes your shelves, books and profile. This is not available yet.</p>
                <div className={styles.sectionActions}>
                    <button type="button" className={styles.deleteAccountButton} disabled
                        title="Coming soon: account deletion needs login support">
                        <Trash2 size={15} /> Delete account (coming soon)
                    </button>
                </div>
            </section>

            {isImageEditorOpen && (
                <UpdateUploadImage
                    imageType="profile"
                    onSave={(newImage) => { setImage(newImage); setIsImageEditorOpen(false); }}
                    onCancel={() => setIsImageEditorOpen(false)}
                />
            )}
        </main>
    );
}