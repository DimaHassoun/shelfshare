import useAppConfig from "../../hooks/useAppConfig.ts";
import styles from "../../pages/LoginSignupPage/LoginSignup.module.css";

/** Demo-mode warning above the signup fields. */
export default function SignupNotice() {
  const { demoMode } = useAppConfig();
  if (!demoMode) return null;
  return (
    <p className={styles.hint}>
      This is a public demo. Use made-up details. Accounts expire after a limited time and are then deleted.
    </p>
  );
}