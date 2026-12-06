import { useState, type FormEvent } from "react";
import { ArrowRight, BookOpen, Sparkles } from "lucide-react";
import { getInstagramHandleError, getPasswordError, getUsernameError, normalizeInstagramHandle } from "../../types/users";
import styles from "./LoginSignup.module.css";
import { useLocation, useNavigate } from 'react-router-dom';
import UpdateUploadImage from "../../components/UpdateOrUploadImage/UpdateUploadImage.tsx";
import { notifyToast } from "../../utils/toastEvents.ts";

type AuthMode = "login" | "signup";

/** Renders the login/signup form and its prototype authentication flow. */
function LoginSignUp() {
	const navigate = useNavigate();
	const location = useLocation();

	const [showPassword, setShowPassword] = useState(false);
	const [passwordError, setPasswordError] = useState<string | null>(null);
	const [usernameError, setUsernameError] = useState<string | null>(null);
	const [isImageEditorOpen, setIsImageEditorOpen] = useState(false);

	const mode: AuthMode = location.pathname === "/login" ? "login" : "signup";
	const isSignup = mode === "signup";

	const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();

		const formData = new FormData(event.currentTarget);
		const password = String(formData.get("password") ?? "");
		const error = isSignup ? getPasswordError(password) : null;
		const username = String(formData.get("username") ?? "");
		const usernameError = isSignup ? getUsernameError(username) : null;
		const instagramHandle = normalizeInstagramHandle(String(formData.get("instagramHandle") ?? ""));
		const sharesInstagram = formData.get("sharesInstagram") === "on";
		const instagramError = isSignup
			? getInstagramHandleError(instagramHandle)
			?? (sharesInstagram && !instagramHandle ? "Add your Instagram username before sharing it" : null)
			: null;

		setPasswordError(error);
		setUsernameError(usernameError)
		if (!error && !usernameError && !instagramError) {
			event.currentTarget.reset();
			navigate("/library");
		}
		if (error) notifyToast(error, "error");
		if (usernameError) notifyToast(usernameError, "error");
		if (instagramError) notifyToast(instagramError, "error");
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
								<input name="username" required placeholder="Choose a library name" maxLength={30} />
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

				<button className={styles.primaryButton} type="submit">
					{isSignup ? "Create my library" : "Open my library"}
					<ArrowRight size={17} />
				</button>

			</form>
			
		</main>
	);
}

export default LoginSignUp;
