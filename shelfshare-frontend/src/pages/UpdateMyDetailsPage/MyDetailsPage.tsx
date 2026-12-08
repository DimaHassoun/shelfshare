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
import { logoutUser, requestDeletion } from "../../Store/sliceAuth.ts";
import { getUiErrorMessage } from "../../api/http.ts";
import DeleteAccountDialog from "../../components/DeleteAccountDialog/DeleteAccountDialog.tsx";
import { GRACE_PERIOD_DAYS } from "../../utils/accountDeletion.ts";

/**
 * One settings page with four independent sections:
 * 1. Account details (first name and last name).
 * 2. Username.
 * 3. Edit profile (bio and photo).
 * 4. Account deletion, which asks for the current password and starts a 15-day grace period.
 */
export default function MyDetailsPage() {
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const currentUserId = useCurrentUserId();
    const profile = useAppSelector((state) => selectUserById(state, currentUserId));
    // Used only to reject a username that another mock user already has.
    const allUsers = useAppSelector((state) => state.users.mockUsers);
    // The real session user: its accountStatus decides whether deletion is already requested.
   
    
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

    // Account section drafts.
    const [username, setUsername] = useState(profile?.username ?? "");
    const [firstName, setFirstName] = useState(profile?.Fname ?? "");
    const [lastName, setLastName] = useState(profile?.Lname ?? "");
    const [accountError, setAccountError] = useState("");
    const [usernameError, setUsernameError] = useState("");

    // Profile section drafts.
    const [bio, setBio] = useState(profile?.bio ?? "");
    const [image, setImage] = useState(profile?.image || DEFAULT_PROFILE_IMAGE);
    const [isImageEditorOpen, setIsImageEditorOpen] = useState(false);

    const isUserFnameLnameChanged = firstName.trim() !== (profile?.Fname ?? "")
        || lastName.trim() !== (profile?.Lname ?? "");
    const isUsernameChanged =
        username.trim().toLowerCase() !== (profile?.username ?? "")

    const isProfileChanged = bio !== (profile?.bio ?? "")
        || image !== (profile?.image || DEFAULT_PROFILE_IMAGE);

    /** Validates the three account fields, then saves them together. */
    function saveUserFnameLname(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const nextFirstName = firstName.trim();
        const nextLastName = lastName.trim();

        if (!nextFirstName) return setAccountError("First name is required.");
        if (!nextLastName) return setAccountError("Last name is required.");


        setAccountError("");
        // TODO(SEC-15): the username change stays on the mock store until the backend has a
        // protected endpoint (current password, verification, rate limit).
        dispatch(updateUser({
            userId: currentUserId,
            changes: { Fname: nextFirstName, Lname: nextLastName },
        }));

        setFirstName(nextFirstName);
        setLastName(nextLastName);
        notifyToast("Account details updated successfully.");
    }
    function saveUsername(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const nextUsername = username.trim().toLowerCase();


        const usernameError = getUsernameError(nextUsername);
        if (usernameError) return setUsernameError(usernameError);
        if (allUsers.some((user) => user.username === nextUsername && user.id !== currentUserId)) {
            return setUsernameError("This username is already taken.");
        }

        setUsernameError("");
        // TODO(SEC-15): the username change stays on the mock store until the backend has a
        // protected endpoint (current password, verification, rate limit).

        dispatch(updateUser({
            userId: currentUserId,
            changes: { username: nextUsername, },
        }));
        setUsername(nextUsername);

        notifyToast("Account details updated successfully.");
    }

    /** Saves the bio and the photo with one button. */
    function saveProfile() {
        dispatch(updateUser({ userId: currentUserId, changes: { bio: bio.trim(), image } }));
        setBio(bio.trim());
        notifyToast("Profile updated successfully.");
    }

    /** Rejects with an Error whose message the dialog shows inline (for example a wrong password). */
    async function confirmDeleteAccount(password: string) {
        try {
            await dispatch(requestDeletion(password)).unwrap();
        } catch (error) {
            throw new Error(getUiErrorMessage(error));
        }
        setIsDeleteDialogOpen(false);
        notifyToast(`Account deletion requested. Log in again within ${GRACE_PERIOD_DAYS} days to cancel it.`);
        await dispatch(logoutUser());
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
                <form className={styles.fields} onSubmit={saveUserFnameLname}>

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
                        <button type="submit" className={styles.saveButton} disabled={!isUserFnameLnameChanged}>
                            <Check size={15} /> Save account details
                        </button>
                    </div>
                </form>
            </section>
            <section className={styles.card}>
                <p className={styles.eyebrow}>Username</p>
                <h2>Change username</h2>
                <p className={styles.lead}>Choose how other readers find you.</p>
                <form className={styles.fields} onSubmit={saveUsername}>
                    <div className={styles.fieldRow}>
                        <label htmlFor="username">Username</label>
                        <input id="username" className={styles.input} value={username} maxLength={30}
                            autoComplete="username" onChange={(event) => { setUsername(event.target.value); setUsernameError(""); }} required />
                    </div>
                    {usernameError && <p className={styles.formError} role="alert">{usernameError}</p>}
                    <div className={styles.sectionActions}>
                        <button type="submit" className={styles.saveButton} disabled={!isUsernameChanged}>
                            <Check size={15} /> Save username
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

            {/* Section 3: delete account (password confirmation, 15-day grace period) */}
            <section className={`${styles.card} ${styles.dangerCard}`}>
                <p className={styles.eyebrow}>Danger zone</p>
                <h2>Delete account</h2>
                <p className={styles.lead}>
                    {`Your account is hidden right away. After ${GRACE_PERIOD_DAYS} days your shelves, books and profile are deleted permanently. You can cancel at any time before then.`}
                </p>
                <div className={styles.sectionActions}>
                    <button type="button" className={styles.deleteAccountButton}
                        onClick={() => setIsDeleteDialogOpen(true)}>
                        <Trash2 size={15} /> Delete account
                    </button>
                </div>
            </section>

            {isDeleteDialogOpen && (
                <DeleteAccountDialog
                    onConfirm={confirmDeleteAccount}
                    onCancel={() => setIsDeleteDialogOpen(false)}
                />
            )}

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