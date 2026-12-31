/** Shared page layout that keeps the navbar and sidebar mounted around route content. */
//import
import { useSelector } from "react-redux";
import { selectIsSidbarCollapsed } from "../../Store/sliceSideBar.ts";
import { Link, Outlet } from "react-router-dom";
//other components
import Navbar from "../Navbar/Navbar.tsx";
import Sidebar from "../Sidebar/Sidebar.tsx";
//styles
import styles from "./Tamplet.module.css";
import DemoCredentialsNotice from "../DemoCredentialsNotice/DemoCredentialsNotice.tsx";

export default function TampletPage() {
  //track sidebar
  const isCollapsed = useSelector(selectIsSidbarCollapsed);

  return (
    <section>
      <a
        href="#main-content"
        className={styles.skipLink}
        onClick={(event) => {
          // Move focus without adding a hash to the URL.
          event.preventDefault();
          document.getElementById("main-content")?.focus();
        }}
      >
        Skip to content
      </a>
      {/*Nav Bar */}
      <header>
        <Navbar />
      </header>
      {/*Sidebar */}
      <div className={`${styles.gridContainer} ${isCollapsed ? styles.collapsed : ""}`}>
        <Sidebar isCollapsed={isCollapsed} />

        {/**Main */}
        <main id="main-content" tabIndex={-1} className={`${styles.box} ${styles.content}`}>
          <DemoCredentialsNotice />
          <Outlet />
          <p style={{ marginTop: "2rem", textAlign: "center" }}>
            <Link to="/accessibility" style={{ color: "inherit" }}>Accessibility statement</Link>
          </p>
        </main>
      </div>
    </section>
  );
}
