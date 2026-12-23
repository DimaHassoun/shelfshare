import { useEffect, useRef } from "react";
import styles from "./ErrorFallback.module.css";

/** isPageRoot: true when no layout around this screen already provides a <main>. */
type Props = { isPageRoot?: boolean };

/** Recovery screen for a crashed part of the UI. It never shows error details (SEC-32). */
export default function ErrorFallback({ isPageRoot = false }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const Wrapper = isPageRoot ? "main" : "div";

  // Move focus to the heading so screen readers announce what happened.
  useEffect(() => { headingRef.current?.focus(); }, []);

  return (
    <Wrapper className={styles.screen}>
      <h1 ref={headingRef} tabIndex={-1}>Something went wrong</h1>
      <p>This part of ShelfShare could not be shown.</p>
      <div className={styles.actions}>
        <button type="button" onClick={() => window.location.reload()}>Reload the page</button>
        {/* A plain link on purpose: a full page load clears the broken state. */}
        <a href="/library">Go to my library</a>
      </div>
    </Wrapper>
  );
}