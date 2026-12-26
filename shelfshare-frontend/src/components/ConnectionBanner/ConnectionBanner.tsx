import { useEffect } from "react";
import { Check, WifiOff } from "lucide-react";
import { fetchMe } from "../../api/authApi.ts";
import { useAppDispatch, useAppSelector } from "../../Store/hooks.ts";
import { selectAuthStatus } from "../../Store/sliceAuth.ts";
import { recoveredShown, selectConnectionStatus } from "../../Store/sliceConnection.ts";
import Spinner from "../Spinner/Spinner.tsx";
import styles from "./ConnectionBanner.module.css";

const FIRST_PROBE_DELAY_MS = 2000;
const MAX_PROBE_DELAY_MS = 30000;
const RECOVERED_VISIBLE_MS = 2500;

/**
 * App-wide indicator: "trying to reconnect" while the server does not answer, then a short
 * "Back online". http.ts reports every answer or failure; this component only probes
 * (GET /api/users/me through the normal request path, so its result is reported the same way).
 */
export default function ConnectionBanner() {
  const dispatch = useAppDispatch();
  const status = useAppSelector(selectConnectionStatus);
  const authStatus = useAppSelector(selectAuthStatus);

  // At startup SessionUnavailable shows its own spinner and retries by itself.
  const hasOwnRetryScreen = authStatus === "unavailable";
  const shouldProbe = status === "offline" && !hasOwnRetryScreen;

  useEffect(() => {
    if (!shouldProbe) return;
    let cancelled = false;
    let probing = false;
    let timer: number | undefined;
    let delay = FIRST_PROBE_DELAY_MS;

    const probe = async () => {
      if (probing) return;
      probing = true;
      try {
        await fetchMe();
      } catch {
        // Nothing to do: http.ts already reported whether the server answered.
      } finally {
        probing = false;
      }
      if (cancelled) return;
      delay = Math.min(delay * 2, MAX_PROBE_DELAY_MS);
      timer = window.setTimeout(probe, delay);
    };

    // The browser says the network is back: do not wait for the next timer.
    const retryNow = () => {
      window.clearTimeout(timer);
      delay = FIRST_PROBE_DELAY_MS;
      void probe();
    };

    timer = window.setTimeout(probe, delay);
    window.addEventListener("online", retryNow);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.removeEventListener("online", retryNow);
    };
  }, [shouldProbe]);

  useEffect(() => {
    if (status !== "recovered") return;
    const timer = window.setTimeout(() => dispatch(recoveredShown()), RECOVERED_VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, [status, dispatch]);

  const isHidden = status === "online" || (status === "offline" && hasOwnRetryScreen);

  // The status region stays mounted, so screen readers announce what appears inside it.
  return (
    <div role="status">
      {!isHidden && (status === "recovered" ? (
        <div className={`${styles.banner} ${styles.recovered}`}>
          <Check className={styles.recoveredIcon} size={16} aria-hidden="true" />
          <span>Back online</span>
        </div>
      ) : (
        <div className={`${styles.banner} ${styles.offline}`}>
          <WifiOff size={16} aria-hidden="true" />
          <span>Can't reach the server. Trying to reconnect…</span>
          <Spinner size={14} />
        </div>
      ))}
    </div>
  );
}