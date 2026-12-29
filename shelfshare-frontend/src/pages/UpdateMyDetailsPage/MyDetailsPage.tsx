import { useState, type FormEvent } from "react";
import { ArrowLeft, Check, Pencil, Trash2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../Store/hooks.ts";
import styles from "./MyDetailsPage.module.css";
import UpdateUploadImage from "../../components/UpdateOrUploadImage/UpdateUploadImage.tsx";
import { getNameError, getPasswordError, getUsernameError } from "../../types/users.ts";
import { getFieldErrorMessage, getFieldErrorMessages, getUiErrorMessage } from "../../api/http.ts";
import { notifyToast } from "../../utils/toastEvents.ts";
import { DEFAULT_PROFILE_IMAGE } from "../../constants/images.ts";
import { changePassword, logoutUser, requestDeletion, selectAuthUser } from "../../Store/sliceAuth.ts";
import DeleteAccountDialog from "../../components/DeleteAccountDialog/DeleteAccountDialog.tsx";
import useAppConfig from "../../hooks/useAppConfig.ts";
import { formatGracePeriod } from "../../utils/accountDeletion.ts";
import { selectUsersProfile, updateUserFullName } from "../../Store/sliceUsersProfile.ts";
import { forgetDemoPassword } from "../../utils/demoCredentials.ts";

/**
 * One settings page with four independent sections:
 * 1. Account details (first name and last name).
 * 2. Username.
 * 3. Edit profile (bio and photo).
 * 4. Change password (current password, new password; every session ends).
 * 5. Account deletion, which asks for the current password and starts a grace period set by the server.
 */
export default function MyDetailsPage() {
    const navigate = useNavigate();

    const gracePeriod = formatGracePeriod(useAppConfig().deletionGraceHours);
    const dispatch = useAppDispatch();
    const authUser = useAppSelector(selectAuthUser);
    const { pending: isProfileUpdatePending } = useAppSelector(selectUsersProfile);
    const [showPassword, setShowPassword] = useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

    // Account section drafts.
    const [username, setUsername] = useState(authUser?.username ?? "");
    const [firstName, setFirstName] = useState(authUser?.firstName ?? "");
    const [lastName, setLastName] = useState(authUser?.lastName ?? "");
    const [accountError, setAccountError] = useState("");
    const [usernameError, setUsernameError] = useState("");

    // Profile section drafts.
    const [bio, setBio] = useState(authUser?.bio ?? "");
    //const [image, setImage] = useState(profile?.image || DEFAULT_PROFILE_IMAGE);
    const image = DEFAULT_PROFILE_IMAGE;
    const [isImageEditorOpen, setIsImageEditorOpen] = useState(false);

    const isUserFnameLnameChanged = firstName.trim() !== (authUser?.firstName ?? "")
        || lastName.trim() !== (authUser?.lastName ?? "");
    const isUsernameChanged =
        username.trim().toLowerCase() !== (authUser?.username ?? "")

    const isProfileChanged = bio !== (authUser?.bio ?? "");

    // Password section drafts.
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [passwordError, setPasswordError] = useState("");
    const [isChangingPassword, setIsChangingPassword] = useState(false);

    /** Validates the two names with the server's rules, then saves them together. */
    async function saveUserFnameLname(event: FormEvent<HTMLFormElement>) {

        event.preventDefault();

        const nextFirstName = firstName.trim();
        const nextLastName = lastName.trim();

        const validationError = getNameError(nextFirstName, "First name")
            ?? getNameError(nextLastName, "Last name");
        if (validationError) return setAccountError(validationError);

        setAccountError("");
        try {
            const saved = await dispatch(updateUserFullName({ firstName: nextFirstName, lastName: nextLastName })).unwrap();
            setFirstName(saved.firstName ?? "");
            setLastName(saved.lastName ?? "");
            notifyToast("Account details updated successfully.");
        } catch (error) {
            // A field problem is shown under the inputs; anything else (network, 429...) as a toast.
            const fieldMessage = getFieldErrorMessage("firstName", error) ?? getFieldErrorMessage("lastName", error);
            if (fieldMessage) setAccountError(fieldMessage);
            else notifyToast(getUiErrorMessage(error), "error");
        }
    }

    function saveUsername(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const nextUsername = username.trim().toLowerCase();


        const usernameError = getUsernameError(nextUsername);
        if (usernameError) return setUsernameError(usernameError);


        setUsernameError("");
        notifyToast("Coming soon!");
        // until the backend has a protected endpoint (current password, verification, rate limit).

        //coming soon
        /*  setUsername(nextUsername);
         notifyToast("Account details updated successfully."); */
    }

    /** Saves the bio and the photo with one button. */
    function saveProfile() {
        //image update coming soon
        notifyToast("Coming soon!");
        // setBio(bio.trim());
        // notifyToast("Profile updated successfully.");
    }

    /** Validates with the server's rules, changes the password, then signs out: the server ended every session. */
    async function savePassword(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isChangingPassword) return;

        if (!currentPassword) return setPasswordError("Enter your current password.");
        const validationError = getPasswordError(newPassword);
        if (validationError) return setPasswordError(validationError);
        if (newPassword === currentPassword) {
            return setPasswordError("Choose a new password that is different from the current one.");
        }

        setPasswordError("");
        setIsChangingPassword(true);
        try {
            await dispatch(changePassword({ currentPassword, newPassword })).unwrap();
        } catch (error) {
            // A field rule problem, WRONG_PASSWORD (403) and 429 all end here with a frontend-owned message.
            setPasswordError(Object.values(getFieldErrorMessages(error))[0] ?? getUiErrorMessage(error));
            setIsChangingPassword(false);
            return;
        }
        forgetDemoPassword(authUser?.username);
        notifyToast("Password changed. Please log in again.");
        navigate("/login", { replace: true });
        await dispatch(logoutUser());
    }

    /** Rejects with an Error whose message the dialog shows inline (for example a wrong password). */
    async function confirmDeleteAccount(password: string) {
        try {
            await dispatch(requestDeletion(password)).unwrap();
        } catch (error) {
            throw new Error(getUiErrorMessage(error), { cause: error });
        }
        setIsDeleteDialogOpen(false);
        notifyToast(`Account deletion requested. Log in again within ${gracePeriod} to cancel it.`);
        navigate("/login", { replace: true });
        await dispatch(logoutUser());
    }

    return (
        <div className={styles.page}>
            <Link className={styles.backButton} to={"/library"}>
                <ArrowLeft size={16} /> Back to my library
            </Link>

            {/* Section 1: account details */}
            <section className={styles.card}>
                <p className={styles.eyebrow}>Account details</p>
                <h1>My details</h1>
                <p className={styles.lead}>Keep your account details current.</p>
                <form className={styles.fields} onSubmit={saveUserFnameLname}>

                    <div className={styles.twoFields}>
                        <div className={styles.fieldRow}>
                            <label htmlFor="firstName">First name</label>
                            <input dir="auto" id="firstName" aria-invalid={accountError.startsWith("First name") || undefined} aria-describedby={accountError ? "account-error" : undefined} className={styles.input} value={firstName} maxLength={50}
                                autoComplete="given-name" onChange={(event) => { setFirstName(event.target.value); setAccountError(""); }} required />
                        </div>
                        <div className={styles.fieldRow}>
                            <label htmlFor="lastName">Last name</label>
                            <input dir="auto" aria-invalid={accountError.startsWith("Last name") || undefined} aria-describedby={accountError ? "account-error" : undefined} id="lastName" className={styles.input} value={lastName} maxLength={50}
                                autoComplete="family-name" onChange={(event) => { setLastName(event.target.value); setAccountError(""); }} required />
                        </div>
                    </div>
                    {accountError && <p id="account-error" className={styles.formError} role="alert">{accountError}</p>}
                    <div className={styles.sectionActions}>
                        <button type="submit" className={styles.saveButton} disabled={!isUserFnameLnameChanged || isProfileUpdatePending}>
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
                        <input aria-invalid={usernameError ? true : undefined} aria-describedby={usernameError ? "username-error" : undefined} id="username" className={styles.input} value={username} maxLength={30}
                            autoComplete="username" onChange={(event) => { setUsername(event.target.value); setUsernameError(""); }} required />
                    </div>
                    {usernameError && <p id="username-error" className={styles.formError} role="alert">{usernameError}</p>}
                    <div className={styles.sectionActions}>
                        <button type="submit" className={styles.saveButton} disabled={!isUsernameChanged}>
                            <Check size={15} /> Save username - coming soon
                        </button>
                    </div>
                </form>
            </section>

            {/* Section 2: bio and photo */}
            <section className={styles.card}>
                <p className={styles.eyebrow}>Your profile</p>
                <h2>Edit profile</h2>
                <div className={styles.photoRow}>
                    <img className={styles.photo} src={image} alt="Current profile photo" />
                    <div className={styles.photoActions}>
                        <button type="button" className={styles.secondaryButton} onClick={() => setIsImageEditorOpen(true)}>
                            <Pencil size={14} /> Change photo
                        </button>
                        <button type="button" className={styles.dangerLink}
                            disabled={image === DEFAULT_PROFILE_IMAGE}>
                            <Trash2 size={14} /> Delete photo
                        </button>
                    </div>
                </div>
                <div className={styles.fieldRow}>
                    <label htmlFor="bio">Bio</label>
                    <textarea dir="auto" id="bio" className={styles.textarea} value={bio} maxLength={500} rows={5}
                        placeholder="Tell readers a little about you" onChange={(event) => setBio(event.target.value)} />
                </div>
                <div className={styles.sectionActions}>
                    <button type="button" className={styles.saveButton} onClick={saveProfile} disabled={!isProfileChanged}>
                        <Check size={15} /> Save profile
                    </button>
                </div>
            </section>

            {/* Section 3: change password (ends every session, so the user logs in again) */}
            <section className={styles.card}>
                <p className={styles.eyebrow}>Password</p>
                <h2>Change password</h2>
                <p className={styles.lead}>
                    Use at least 12 characters. After the change you are signed out everywhere and log in again.
                </p>
                <form className={styles.fields} onSubmit={savePassword}>
                    <div className={styles.fieldRow}>
                        <label htmlFor="currentPassword">Current password</label>
                        <span className={styles.passwordField}>
                            <input aria-invalid={/current password|not correct/.test(passwordError) || undefined} aria-describedby={passwordError ? "password-error" : undefined} id="currentPassword" type={showPassword ? "text" : "password"} className={styles.input} value={currentPassword}
                                maxLength={128} autoComplete="current-password" disabled={isChangingPassword}
                                onChange={(event) => { setCurrentPassword(event.target.value); setPasswordError(""); }} required placeholder="********" />
                            <button aria-label={showPassword ? "Hide passwords" : "Show passwords"} type="button" onClick={() => setShowPassword((visible) => !visible)}>
                                {showPassword ? "Hide" : "Show"}
                            </button>
                        </span>
                    </div>
                    <div className={styles.fieldRow}>
                        <label htmlFor="newPassword">New password</label>
                        <span className={styles.passwordField}>
                            <input aria-invalid={(passwordError !== "" && !/current password|not correct/.test(passwordError)) || undefined} aria-describedby={passwordError ? "password-error" : undefined} id="newPassword" type={showPassword ? "text" : "password"} className={styles.input} value={newPassword}
                                maxLength={128} autoComplete="new-password" disabled={isChangingPassword}
                                onChange={(event) => { setNewPassword(event.target.value); setPasswordError(""); }} required placeholder="********" />
                            <button aria-label={showPassword ? "Hide passwords" : "Show passwords"} type="button" onClick={() => setShowPassword((visible) => !visible)}>
                                {showPassword ? "Hide" : "Show"}
                            </button>
                        </span>
                    </div>
                    {passwordError && <p id="password-error" className={styles.formError} role="alert">{passwordError}</p>}
                    <div className={styles.sectionActions}>
                        <button type="submit" className={styles.saveButton}
                            disabled={!currentPassword || !newPassword || isChangingPassword} aria-busy={isChangingPassword}>
                            <Check size={15} /> {isChangingPassword ? "Changing…" : "Change password"}
                        </button>
                    </div>
                </form>
            </section>

            {/* Section 4: delete account (password confirmation, grace period set by the server) */}
            <section className={`${styles.card} ${styles.dangerCard}`}>
                <p className={styles.eyebrow}>Danger zone</p>
                <h2>Delete account</h2>
                <p className={styles.lead}>
                    {`Your account is hidden right away. After ${gracePeriod} your shelves, books and profile are deleted permanently. You can cancel at any time before then.`}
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
                    onSave={() => { setIsImageEditorOpen(false); }/* (newImage) => { setImage(newImage); setIsImageEditorOpen(false); } */}
                    onCancel={() => setIsImageEditorOpen(false)}
                />
            )}
        </div>
    );
}