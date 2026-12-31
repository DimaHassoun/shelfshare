import type { ReactNode } from "react";
import { BookOpen } from "lucide-react";
import { Link } from "react-router-dom";
import styles from "../../pages/LoginSignupPage/LoginSignup.module.css";

type Props = { title: ReactNode; lede: string; children: ReactNode };

/** Same two-column frame as the login page, for the password recovery pages. */
export default function AuthShell({ title, lede, children }: Props) {
  return (
    <main id="main-content" tabIndex={-1} className={styles.page}>
      <section className={styles.authCopy}>
        <div className={styles.authBrand}>
          <span className={styles.brandMark} aria-hidden="true">
            <BookOpen size={22} strokeWidth={1.8} />
          </span>
          <span>ShelfShare</span>
        </div>
        <div className={styles.authIntro}>
          <h1>{title}</h1>
          <p className={styles.authLede}>{lede}</p>
        </div>
      </section>
      <div className={styles.authCard}>
        {children}
        <Link to="/accessibility" className={styles.forgotLink}>Accessibility statement</Link>
      </div>
    </main>
  );
}