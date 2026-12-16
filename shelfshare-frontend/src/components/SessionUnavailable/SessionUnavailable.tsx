import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";
import { useAppDispatch } from "../../Store/hooks.ts";
import { checkSession } from "../../Store/sliceAuth.ts";
import Spinner from "../Spinner/Spinner.tsx";
import styles from "./SessionUnavailable.module.css";

const FIRST_RETRY_DELAY_MS = 2000;
const MAX_RETRY_DELAY_MS = 30000;

/**
 * Shown when the startup session check could not reach the server.
 * It retries by itself with a growing delay. When a check succeeds, the auth status changes
 * and the route guards replace this screen, so nothing here has to navigate.
 */
export default function SessionUnavailable() {
  const dispatch = useAppDispatch();
  const [isRetrying, setIsRetrying] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;
    let delay = FIRST_RETRY_DELAY_MS;

    const retry = async () => {
      setIsRetrying(true);
      await dispatch(checkSession());
      if (cancelled) return;
      setIsRetrying(false);
      delay = Math.min(delay * 2, MAX_RETRY_DELAY_MS);
      timer = window.setTimeout(retry, delay);
    };

    timer = window.setTimeout(retry, delay);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [dispatch]);

  async function retryNow() {
    if (isRetrying) return;
    setIsRetrying(true);
    await dispatch(checkSession());
    setIsRetrying(false);
  }

  return (
    <main className={styles.screen} role="alert">
      <section className={styles.card}>
        <WifiOff className={styles.icon} size={30} aria-hidden="true" />
        <h1>We can't reach ShelfShare</h1>
        <p>Check your connection. We keep trying, and this page continues by itself as soon as the server answers.</p>
        <span className={styles.status} aria-live="polite">
          {isRetrying ? <><Spinner size={14} /> Reconnecting…</> : "Trying again shortly"}
        </span>
        <button type="button" className={styles.retryButton} onClick={retryNow} disabled={isRetrying}>
          Try now
        </button>
      </section>
    </main>
  );
}