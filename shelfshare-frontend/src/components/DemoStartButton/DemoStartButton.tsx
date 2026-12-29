import { useState } from "react";
import useAppConfig from "../../hooks/useAppConfig.ts";
import { createDemoAccount } from "../../api/configApi.ts";
import { getUiErrorMessage, toUiError } from "../../api/http.ts";
import { useAppDispatch } from "../../Store/hooks.ts";
import { loginUser } from "../../Store/sliceAuth.ts";
import { saveDemoCredentials } from "../../utils/demoCredentials.ts";
import styles from "../../pages/LoginSignupPage/LoginSignup.module.css";

/** Creates a temporary account and logs in. Renders nothing outside demo mode. */
export default function DemoStartButton() {
  const { demoMode } = useAppConfig();
  const dispatch = useAppDispatch();
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");

  if (!demoMode) return null;

  async function start() {
    if (isBusy) return;
    setIsBusy(true);
    setError("");
    try {
      const credentials = await createDemoAccount().catch((caught: unknown) => { throw toUiError(caught); });
      saveDemoCredentials(credentials); // before login: the next page shows them
      await dispatch(loginUser(credentials)).unwrap();
    } catch (caught) {
      setError(getUiErrorMessage(caught));
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <>
      <button type="button" className={styles.primaryButton} onClick={start} disabled={isBusy} aria-busy={isBusy}>
        {isBusy ? "Preparing your demo…" : "Try the demo"}
      </button>
      {error && <p className={styles.errorMessage} role="alert">{error}</p>}
    </>
  );
}