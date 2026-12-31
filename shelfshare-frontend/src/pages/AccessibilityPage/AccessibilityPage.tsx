import { Link } from "react-router-dom";
import { CONTACT_EMAIL } from "../../constants/contact.ts";
import styles from "./AccessibilityPage.module.css";

export default function AccessibilityPage() {
  return (
    <main id="main-content" tabIndex={-1} className={styles.page}>
      <Link to="/login">Back to ShelfShare</Link>
      <h1>Accessibility statement</h1>
      <p>
        I want ShelfShare to be usable by everyone. I are working toward Israeli Standard 5568
        (based on WCAG 2.0 level AA). I do not yet claim full compliance.
      </p>

      <h2>What has been done</h2>
      <ul>
        <li>Controls can be reached and used with a keyboard, with a visible focus outline.</li>
        <li>A skip link and a title for each page.</li>
        <li>Form fields have labels, and errors are linked to their fields.</li>
        <li>Status messages are announced to screen readers.</li>
        <li>Less motion for people who ask for it in their device settings.</li>
      </ul>

      <h2>Known limitations</h2>
      <ul>
        <li>The interface is available in English only.</li>
        <li>Full testing with screen readers and at 200% zoom is not finished.</li>
      </ul>

      <h2>Report a problem</h2>
      <p>
        Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. Tell me the page, what you tried
        to do, and the browser or assistive technology you used.
      </p>

      <p>Last updated: 31 December 2026.</p>
    </main>
  );
}