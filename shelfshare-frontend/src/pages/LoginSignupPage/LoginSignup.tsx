import { useState, type FormEvent } from "react";
import { ArrowRight, BookOpen, Sparkles } from "lucide-react";
import { getPasswordError, getUsernameError } from "../../types/users";
import styles from "./LoginSignup.module.css";
import { useLocation, useNavigate } from 'react-router-dom';
import { notifyToast } from "../../utils/toastEvents.ts";
import { getUiErrorMessage } from "../../api/http.ts";
import { useAppDispatch } from "../../Store/hooks.ts";
import { loginUser, signupUser } from "../../Store/sliceAuth.ts";
import PendingDeletionDialog from "../../components/PendingDeletionDialog/PendingDeletionDialog.tsx";

type AuthMode = "login" | "signup";

/** Renders the login/signup form. After success, the route guard redirects to the right page. */
function LoginSignUp() {
	const navigate = useNavigate();
	const location = useLocation();
	const dispatch = useAppDispatch();

	const [showPassword, setShowPassword] = useState(false);
	const [passwordError, setPasswordError] = useState<string | null>(null);
	const [usernameError, setUsernameError] = useState<string | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);

	const mode: AuthMode = location.pathname === "/login" ? "login" : "signup";
	const isSignup = mode === "signup";

	const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (isSubmitting) return;

		const form = event.currentTarget;
		const formData = new FormData(form);
		const email = String(formData.get("email") ?? "");
		const password = String(formData.get("password") ?? "");

		if (!isSignup) {
			setIsSubmitting(true);
			try {
				await dispatch(loginUser({ email, password })).unwrap();
				form.reset();
			} catch (error) {
				notifyToast(getUiErrorMessage(error), "error");
			} finally {
				setIsSubmitting(false);
			}
			return;
		}

		const username = String(formData.get("username") ?? "");
		const firstName = String(formData.get("firstName") ?? "");
		const lastName = String(formData.get("lastName") ?? "");
		const nextPasswordError = getPasswordError(password);
		const nextUsernameError = getUsernameError(username);

		setPasswordError(nextPasswordError);
		setUsernameError(nextUsernameError);
		if (nextPasswordError) notifyToast(nextPasswordError, "error");
		if (nextUsernameError) notifyToast(nextUsernameError, "error");
		if (nextPasswordError || nextUsernameError) return;

		setIsSubmitting(true);
		try {
			await dispatch(signupUser({ username, email, password, firstName, lastName })).unwrap();
			form.reset();
		} catch (error) {
			notifyToast(getUiErrorMessage(error), "error");
		} finally {
			setIsSubmitting(false);
		}
	};

	/** Switch between login and signup fields and clear any prior validation error. */
	const changeMode = (nextMode: AuthMode) => {
		setPasswordError(null);
		setUsernameError(null);
		navigate(nextMode === "login" ? "/login" : "/signup");
	};

	return (
		<main className={styles.page}>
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
					<button className={!isSignup ? styles.activeTab : ""} type="button" onClick={() => changeMode("login")}>
						Log in
					</button>
					<button className={isSignup ? styles.activeTab : ""} type="button" onClick={() => changeMode("signup")}>
						Sign up
					</button>
				</div>

				{/* Signup-only profile fields are conditionally rendered based on the selected mode. */}
				<div className={styles.fields}>
					{isSignup && (
						<>
							<div className={styles.fieldGrid}>
								<label className={styles.fieldLabel}>
									First name
									<input name="firstName" required placeholder="First name" maxLength={50} />
								</label>
								<label className={styles.fieldLabel}>
									Last name
									<input name="lastName" required placeholder="Last name" maxLength={50} />
								</label>
							</div>
							<label className={styles.fieldLabel}>
								Username
								<input name="username" required placeholder="Choose a library name" maxLength={30} autoComplete="username" />
								{usernameError && <span className={styles.errorMessage}>{usernameError}</span>}
							</label>
						</>
					)}
					<label className={styles.fieldLabel}>
						Email
						<input name="email" required placeholder="you@example.com" type="email" autoComplete="email" maxLength={254} />
					</label>
					<label className={styles.fieldLabel}>
						Password
						<span className={styles.passwordField}>
							<input name="password" required placeholder="********" type={showPassword ? "text" : "password"} autoComplete={isSignup ? "new-password" : "current-password"} maxLength={128} />
							<button type="button" onClick={() => setShowPassword((visible) => !visible)}>
								{showPassword ? "Hide" : "Show"}
							</button>
						</span>
						{passwordError && <span className={styles.errorMessage}>{passwordError}</span>}
					</label>
				</div>

				<button className={styles.primaryButton} type="submit" disabled={isSubmitting}>
					{isSignup ? "Create my library" : "Open my library"}
					<ArrowRight size={17} />
				</button>

			</form>
			<PendingDeletionDialog />
		</main>
	);
}

export default LoginSignUp;