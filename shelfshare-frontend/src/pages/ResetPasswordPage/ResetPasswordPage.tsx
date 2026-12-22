import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import AuthShell from "../../components/AuthShell/AuthShell.tsx";
import Spinner from "../../components/Spinner/Spinner.tsx";
import { resetPasswordRequest } from "../../api/authApi.ts";
import { getFieldErrorMessages, toUiError } from "../../api/http.ts";
import { getPasswordError } from "../../types/users.ts";
import { notifyToast } from "../../utils/toastEvents.ts";
import styles from "../LoginSignupPage/LoginSignup.module.css";

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  // The token comes from the link fragment (#token=...). It is read once into memory.
  const [showPassword, setShowPassword] = useState(false);
  const [token] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // Remove the token from the address bar and the history entry right away.
  useEffect(() => {
    if (window.location.hash) window.history.replaceState(null, "", window.location.pathname);
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving || !token) return;
    const passwordError = getPasswordError(newPassword);
    if (passwordError) return setError(passwordError);
    if (newPassword !== confirm) return setError("The two passwords do not match.");

    setError("");
    setIsSaving(true);
    try {
      await resetPasswordRequest({ token, newPassword });
      notifyToast("Password changed. Please log in.");
      navigate("/login", { replace: true });
    } catch (caught) {
      const fieldMessage = Object.values(getFieldErrorMessages(caught))[0];
      const ui = toUiError(caught);
      // A 400 without field errors is the single generic "bad, expired or used token" answer.
      setError(fieldMessage ?? (ui.kind === "validation"
        ? "This reset link is invalid or has expired. Request a new one."
        : ui.message));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <AuthShell title={<>Choose a<br /><em>new password.</em></>} lede="After the change you log in again with the new password.">
      {!token ? (
        <div className={styles.fields}>
          <p>This reset link is incomplete. Please request a new one.</p>
          <Link to="/forgot-password">Request a new link</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <div className={styles.fields}>
            <label className={styles.fieldLabel}>
              New password
              <span className={styles.passwordField}>
                <input type={showPassword ? "text" : "password"} required placeholder="********" maxLength={128} autoComplete="new-password"
                  value={newPassword} disabled={isSaving}
                  onChange={(event) => { setNewPassword(event.target.value); setError(""); }} />
                <button type="button" onClick={() => setShowPassword((visible) => !visible)}>
                  {showPassword ? "Hide" : "Show"}
                </button>
              </span>
            </label>
            <label className={styles.fieldLabel}>
              Repeat the new password
              <span className={styles.passwordField}>
                <input type={showPassword ? "text" : "password"} required placeholder="********" maxLength={128} autoComplete="new-password"
                  value={confirm} disabled={isSaving}
                  onChange={(event) => { setConfirm(event.target.value); setError(""); }} />
                <button type="button" onClick={() => setShowPassword((visible) => !visible)}>
                  {showPassword ? "Hide" : "Show"}
                </button>
              </span>
              {error && <span className={styles.errorMessage} role="alert">{error}</span>}
            </label>
          </div>
          <button className={styles.primaryButton} type="submit" disabled={isSaving} aria-busy={isSaving}>
            {isSaving ? "Saving…" : "Change password"}
            {isSaving ? <Spinner size={16} /> : <ArrowRight size={17} />}
          </button>
        </form>
      )}
    </AuthShell>
  );
}