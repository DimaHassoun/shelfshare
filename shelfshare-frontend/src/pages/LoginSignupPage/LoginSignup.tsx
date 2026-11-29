import { useState, type FormEvent } from "react";
import { ArrowRight, BookOpen, Sparkles } from "lucide-react";
import { getPasswordError, getUsernameError } from "../../types/users";
import styles from "./LoginSignup.module.css";
import { useNavigate } from 'react-router-dom';
import { HAND_OFF_OPTIONS } from "../../constants/handOffOptions.ts";
import UpdateUploadImage from "../../components/UpdateOrUploadImage/UpdateUploadImage.tsx";
import { notifyToast } from "../../utils/toastEvents.ts";

type AuthMode = "login" | "signup";

/** Renders the login/signup form and its prototype authentication flow. */
function LoginSignUp() {
	const navigate = useNavigate();

	const [mode, setMode] = useState<AuthMode>("signup");
	const [showPassword, setShowPassword] = useState(false);
	const [passwordError, setPasswordError] = useState<string | null>(null);
	const [usernameError, setUsernameError] = useState<string | null>(null);
	const [profileImage, setProfileImage] = useState("");
	const [isImageEditorOpen, setIsImageEditorOpen] = useState(false);

	const isSignup = mode === "signup";

	/** Validate signup passwords, then reset the form and navigate to the library. */
	const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();

		const formData = new FormData(event.currentTarget);
		const password = String(formData.get("password") ?? "");
		const error = isSignup ? getPasswordError(password) : null;
		const username = String(formData.get("username") ?? "");
		const usernameError = isSignup ? getUsernameError(username) : null;

		setPasswordError(error);
		setUsernameError(usernameError)
		if (!error && !usernameError) {
			event.currentTarget.reset();
			navigate("/library");
		}
		if (error) notifyToast(error, "error");
		if (usernameError) notifyToast(usernameError, "error");
	};

	/** Switch between login and signup fields and clear any prior validation error. */
	const changeMode = (nextMode: AuthMode) => {
		setMode(nextMode);
		setPasswordError(null);
		setUsernameError(null);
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
									<input name="firstName" required placeholder="First name" maxLength={50}/>
								</label>
								<label className={styles.fieldLabel}>
									Last name
									<input name="lastName" required placeholder="Last name"maxLength={50} />
								</label>
							</div>
							<label className={styles.fieldLabel}>
								Username
								<input name="username" required placeholder="Choose a library name" maxLength={30}/>
								{usernameError && <span className={styles.errorMessage}>{usernameError}</span>}
							</label>
						</>
					)}
					<label className={styles.fieldLabel}>
						Email
						<input name="email" required placeholder="you@example.com" type="email" autoComplete="email" maxLength={254}/>
					</label>
					<label className={styles.fieldLabel}>
						Password
						<span className={styles.passwordField}>
							<input name="password" required placeholder="********" type={showPassword ? "text" : "password"} autoComplete={isSignup ? "new-password" : "current-password"} maxLength={128}/>
							<button type="button" onClick={() => setShowPassword((visible) => !visible)}>
								{showPassword ? "Hide" : "Show"}
							</button>
						</span>
						{passwordError && <span className={styles.errorMessage}>{passwordError}</span>}
					</label>
					{isSignup && (
						<>
							<label className={styles.fieldLabel}>
								<span className={styles.fieldTitle}>Profile image <span className={styles.optional}>(optional)</span></span>
								<div className={styles.imageUpload}>
									{profileImage && <img className={styles.imagePreview} src={profileImage} alt="Selected profile" />}
									<button className={styles.imageButton} type="button" onClick={() => setIsImageEditorOpen(true)}>
										{profileImage ? "Change photo" : "Choose photo"}
									</button>
									<input name="image" type="hidden" value={profileImage} />
								</div>
							</label>
							<label className={styles.fieldLabel}>
								<span className={styles.fieldTitle}>Preferred hand-off <span className={styles.optional}>(optional)</span></span>
								<select name="preferredHandOff" defaultValue="">
									<option value="">Choose an option</option>
									{HAND_OFF_OPTIONS.map((option) => <option key={option}>{option}</option>)}
								</select>
							</label>
							<label className={styles.fieldLabel}>
								<span className={styles.fieldTitle}>Address <span className={styles.optional}>(optional)</span></span>
								<input name="address" placeholder="Your pickup address" />
							</label>
							<label className={styles.fieldLabel}>
								<span className={styles.fieldTitle}>WhatsApp number <span className={styles.optional}>(optional)</span></span>
								<input name="whatsAppNumber" placeholder="Your WhatsApp number" type="tel" maxLength={16}/>
							</label>
							<label className={styles.fieldLabel}>
								<span className={styles.fieldTitle}>Bio <span className={styles.optional}>(optional)</span></span>
								<textarea name="bio" placeholder="Tell your future book neighbours a little about you" rows={3} />
							</label>
							<div className={styles.checkboxes}>
								<label className={styles.checkboxLabel}>
									<input name="sharesEmail" type="checkbox" />
									<span>Share my email with other readers <span className={styles.optional}>(optional)</span></span>
								</label>
								<label className={styles.checkboxLabel}>
									<input name="isOpenLibrary" type="checkbox" />
									<span>Open my library <span className={styles.optional}>(optional)</span></span>
								</label>
								<label className={styles.checkboxLabel}>
									<input name="sharesAddress" type="checkbox" />
									<span>Share my address <span className={styles.optional}>(optional)</span></span>
								</label>
								<label className={styles.checkboxLabel}>
									<input name="sharesWhatsApp" type="checkbox" />
									<span>Share my WhatsApp number <span className={styles.optional}>(optional)</span></span>
								</label>
							</div>
						</>
					)}
				</div>

				<button className={styles.primaryButton} type="submit">
					{isSignup ? "Create my library" : "Open my library"}
					<ArrowRight size={17} />
				</button>
				
			</form>
			{isImageEditorOpen && (
				<UpdateUploadImage
					imageType="profile"
					onSave={(image) => { setProfileImage(image); setIsImageEditorOpen(false); }}
					onCancel={() => setIsImageEditorOpen(false)}
				/>
			)}
		</main>
	);
}

export default LoginSignUp;
