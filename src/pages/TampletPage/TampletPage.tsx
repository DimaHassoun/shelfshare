/* *Created By Dima H App BookShelf */

import Navbar from "../../components/Navbar/Navbar.tsx";
import styles from "./TampletPage.module.css";

type Props = { 
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
  children: React.ReactNode;
};
export default function LibraryPage({ isCollapsed, setIsCollapsed ,children}: Props) {
  console.log(`Is the sidebar collapsed (F/T):${isCollapsed}`);

  return (
    <div>
      <section >
        <div >
          <Navbar isCollapsed={isCollapsed} setIsCollapsed={setIsCollapsed} /></div>
        <div className={`${styles.gridContainer} ${isCollapsed ? styles.collapsed : ""}`}>
          <aside className={`${styles.box} ${styles.sidebar}`}>
            <div className={styles.brand}>
              <div className={styles.logoBox}>
                <span className={styles.logoInitial}>S</span>
              </div>
              <div>
                <h1 className={styles.brandTitle}>Shelf Share</h1>
                <p className={styles.brandSubtitle}>Your shelves, your story</p>
              </div>
            </div>
          </aside>
          {/**Main */}
          <main className={`${styles.box} ${styles.content}`}>
            {children}
          </main>
        </div>
      </section>
    </div>
  );
}
