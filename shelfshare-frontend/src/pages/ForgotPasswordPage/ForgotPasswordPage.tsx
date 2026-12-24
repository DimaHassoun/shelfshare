import { useState, type FormEvent, useRef, useEffect } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import AuthShell from "../../components/AuthShell/AuthShell.tsx";
import Spinner from "../../components/Spinner/Spinner.tsx";
import { forgotPasswordRequest } from "../../api/authApi.ts";
import { toUiError } from "../../api/http.ts";
import { getEmailError, normalizeEmail } from "../../types/users.ts";
import styles from "../LoginSignupPage/LoginSignup.module.css";

/** Always shows the same confirmation: the page never tells whether the email has an account. */
export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const sentRef = useRef<HTMLParagraphElement>(null);

  // The form is replaced, so move focus to the confirmation text.
  useEffect(() => { if (isSent) sentRef.current?.focus(); }, [isSent]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSending) return;
    const normalized = normalizeEmail(email);
    const emailError = getEmailError(normalized);
    if (emailError) return setError(emailError);

    setError("");
    setIsSending(true);
    try {
      await forgotPasswordRequest({ email: normalized });
      setIsSent(true);
    } catch (caught) {
      setError(toUiError(caught).message); // for example a 429 with the wait time
    } finally {
      setIsSending(false);
    }
  }

  return (
    <AuthShell title={<>Forgot your<br /><em>password?</em></>} lede="We will email you a link to choose a new one.">
      {isSent ? (
        <div className={styles.fields}>
          <p ref={sentRef} tabIndex={-1}>If an account exists for that email, we sent a reset link. It works for 30 minutes.</p>
          <Link to="/login">Back to log in</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <div className={styles.fields}>
            <label className={styles.fieldLabel}>
              Email
              <input type="email" required maxLength={254} autoComplete="email" placeholder="you@example.com"
                value={email} disabled={isSending}
                onChange={(event) => { setEmail(event.target.value); setError(""); }} />
              {error && <span className={styles.errorMessage} role="alert">{error}</span>}
            </label>
          </div>
          <button className={styles.primaryButton} type="submit" disabled={isSending} aria-busy={isSending}>
            {isSending ? "Sending…" : "Send reset link"}
            {isSending ? <Spinner size={16} /> : <ArrowRight size={17} />}
          </button>
          <Link to="/login">Back to log in</Link>
        </form>
      )}
    </AuthShell>
  );
}