import { useState, type FormEvent } from "react";
import { ArrowRight, BookOpen, Sparkles } from "lucide-react";
import { getEmailError, getNameError, getPasswordError, getUsernameError, normalizeEmail } from "../../types/users";
import styles from "./LoginSignup.module.css";
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { notifyToast } from "../../utils/toastEvents.ts";
import { getFieldErrorMessages, getUiErrorCode, getUiErrorMessage } from "../../api/http.ts";
import { useAppDispatch } from "../../Store/hooks.ts";
import { isAccountCreated, loginUser, signupUser } from "../../Store/sliceAuth.ts";
import PendingDeletionDialog from "../../components/PendingDeletionDialog/PendingDeletionDialog.tsx";
import Spinner from "../../components/Spinner/Spinner.tsx";
import FormField from "../../components/FormField/FormField.tsx";
import DemoStartButton from "../../components/DemoStartButton/DemoStartButton.tsx";
import SignupNotice from "../../components/SignupNotice/SignupNotice.tsx";

type AuthMode = "login" | "signup";
type FieldName = "firstName" | "lastName" | "username" | "email" | "password";
type FieldErrors = Partial<Record<FieldName, string>>;

/** Server rules for the password, in the order the user should read them. */
const PASSWORD_ERROR_KEYS = [
	"passwordLengthValid",
	"passwordCharsValid",
	"passwordNotCommon",
	"passwordDifferentFromAccountName",
] as const;

/** Renders the login/signup form. After success, the route guard redirects to the right page. */
function LoginSignUp() {
	const navigate = useNavigate();
	const location = useLocation();
	const dispatch = useAppDispatch();

	const [showPassword, setShowPassword] = useState(false);
	const [errors, setErrors] = useState<FieldErrors>({});
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [formError, setFormError] = useState("");

	const mode: AuthMode = location.pathname === "/login" ? "login" : "signup";
	const isSignup = mode === "signup";

	/** Removes the error of one field as soon as the user edits it. */
	const clearError = (field: FieldName) => {
		setFormError("");
		setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));
	};

	/** Moves focus to the first field that has an error. */
	const focusFirstError = (form: HTMLFormElement, fieldErrors: FieldErrors) => {
		const first = Object.keys(fieldErrors)[0];
		if (first) (form.elements.namedItem(first) as HTMLInputElement | null)?.focus();
	};

	const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (isSubmitting) return;
		setFormError("");

		const form = event.currentTarget;
		const formData = new FormData(form);
		const email = normalizeEmail(String(formData.get("email") ?? ""));
		const password = String(formData.get("password") ?? "");

		if (!isSignup) {
			setIsSubmitting(true);
			try {
				await dispatch(loginUser({ email, password })).unwrap();
				form.reset();
			} catch (error) {
				setFormError(getUiErrorMessage(error));
			} finally {
				setIsSubmitting(false);
			}
			return;
		}

		const username = String(formData.get("username") ?? "");
		const firstName = String(formData.get("firstName") ?? "");
		const lastName = String(formData.get("lastName") ?? "");

		// The same rules as the server, so the user sees the exact reason without a request.
		const nextErrors: FieldErrors = {};
		const firstNameError = getNameError(firstName, "First name");
		const lastNameError = getNameError(lastName, "Last name");
		const usernameError = getUsernameError(username);
		const emailError = getEmailError(email);
		const passwordError = getPasswordError(password);
		if (firstNameError) nextErrors.firstName = firstNameError;
		if (lastNameError) nextErrors.lastName = lastNameError;
		if (usernameError) nextErrors.username = usernameError;
		if (emailError) nextErrors.email = emailError;
		if (passwordError) nextErrors.password = passwordError;

		setErrors(nextErrors);
		if (Object.keys(nextErrors).length) {
			focusFirstError(form, nextErrors);
			return;
		}

		setIsSubmitting(true);
		try {
			await dispatch(signupUser({ username, email, password, firstName, lastName })).unwrap();
			form.reset();
		} catch (error) {
			// The account exists but the automatic login failed: do not let the user retry the signup.
			if (isAccountCreated(error)) {
				form.reset();
				setErrors({});
				notifyToast("Your account was created. Please log in.");
				navigate("/login");
				return;
			}

			// Messages are written in the frontend (api/http.ts); the server only says WHICH field failed.
			const serverMessages = getFieldErrorMessages(error);
			const code = getUiErrorCode(error);
			const serverErrors: FieldErrors = {};
			if (serverMessages.firstName) serverErrors.firstName = serverMessages.firstName;
			if (serverMessages.lastName) serverErrors.lastName = serverMessages.lastName;
			if (serverMessages.username) serverErrors.username = serverMessages.username;
			if (serverMessages.email) serverErrors.email = serverMessages.email;
			const passwordKey = PASSWORD_ERROR_KEYS.find((key) => serverMessages[key]);
			if (passwordKey) serverErrors.password = serverMessages[passwordKey];
			if (code === "USERNAME_TAKEN" || code === "USERNAME_RESERVED") serverErrors.username = getUiErrorMessage(error);
			if (code === "EMAIL_TAKEN") serverErrors.email = getUiErrorMessage(error);

			setErrors(serverErrors);
			if (Object.keys(serverErrors).length) focusFirstError(form, serverErrors);
			else setFormError(getUiErrorMessage(error));
		} finally {
			setIsSubmitting(false);
		}
	};

	/** Switch between login and signup fields and clear any prior validation error. */
	const changeMode = (nextMode: AuthMode) => {
		setErrors({});
		navigate(nextMode === "login" ? "/login" : "/signup");
		setFormError("");
	};

	return (
		<main id="main-content" tabIndex={-1} className={styles.page}>
			<section className={styles.authCopy}>
				<div className={styles.authBrand}>
					<span className={styles.brandMark} aria-hidden="true">
						<BookOpen size={22} strokeWidth={1.8} />
					</span>
					<span>ShelfShare</span>
				</div>

				<div className={styles.authIntro}>
					<p className={styles.eyebrow}><Sparkles size={14} /> A local book community</p>
					<h1>Pass a story<br /><em>forward.</em></h1>
					<p className={styles.authLede}>A softer place to discover real books from real people - the ones ready for a new shelf.</p>
				</div>

				<p className={styles.authFoot}>Every shelf has a second chapter.</p>
			</section>

			<form className={styles.authCard} onSubmit={handleSubmit}>
				<div className={styles.authTabs} aria-label="Authentication option">
					<button aria-pressed={!isSignup} className={!isSignup ? styles.activeTab : ""} type="button" onClick={() => changeMode("login")}>
						Log in
					</button>
					<button aria-pressed={isSignup} className={isSignup ? styles.activeTab : ""} type="button" onClick={() => changeMode("signup")}>
						Sign up
					</button>
				</div>

				{/* Signup-only profile fields are conditionally rendered based on the selected mode. */}
				<div className={styles.fields}>
					{isSignup && <SignupNotice />}

					{isSignup && (
						<>
							<div className={styles.fieldGrid}>
								<FormField dir="auto" label="First name" name="firstName" required placeholder="First name" maxLength={50}
									autoComplete="given-name" hint="No spaces" error={errors.firstName} onChange={() => clearError("firstName")} />
								<FormField dir="auto" label="Last name" name="lastName" required placeholder="Last name" maxLength={50}
									autoComplete="family-name" hint="No spaces" error={errors.lastName} onChange={() => clearError("lastName")} />
							</div>
							<FormField label="Username" name="username" required placeholder="Choose a library name" maxLength={30}
								autoComplete="username" hint="3–30 English letters, numbers or underscores"
								error={errors.username} onChange={() => clearError("username")} />
						</>
					)}
					<FormField label="Email" name="email" required placeholder="you@example.com" type="email" autoComplete="email"
						maxLength={254} error={errors.email} onChange={() => clearError("email")} />
					<FormField label="Password" name="password" required placeholder="********" maxLength={128}
						type={showPassword ? "text" : "password"} autoComplete={isSignup ? "new-password" : "current-password"}
						hint={isSignup ? "At least 12 characters: English letters, numbers, spaces and symbols" : undefined}
						error={errors.password} onChange={() => clearError("password")}
						action={
							<button type="button" aria-label={showPassword ? "Hide password" : "Show password"}
								onClick={() => setShowPassword((visible) => !visible)}>
								{showPassword ? "Hide" : "Show"}
							</button>
						} />
					{!isSignup && <Link to="/forgot-password" className={styles.forgotLink}>Forgot password?</Link>}
					{formError && <p className={styles.errorMessage} role="alert">{formError}</p>}
				</div>

				<button className={styles.primaryButton} type="submit" disabled={isSubmitting} aria-busy={isSubmitting}>
					{isSubmitting
						? (isSignup ? "Creating your library…" : "Opening your library…")
						: (isSignup ? "Create my library" : "Open my library")}
					{isSubmitting ? <Spinner size={16} /> : <ArrowRight size={17} />}
				</button>
				<DemoStartButton />
			</form>
			<PendingDeletionDialog />
		</main>
	);
}

export default LoginSignUp;