/* *Created By Dima H App BookShelf */

import { useSelector } from "react-redux";
import Navbar from "../../components/Navbar/Navbar.tsx";
import styles from "./TampletPage.module.css";

type Props = {
  children: React.ReactNode;
};

export default function TampletPage({ children }: Props) {
  const isCollapsed = useSelector((state: any) => state.sidebar.isCollapsed);

  console.log(`Is the sidebar collapsed (F/T):${isCollapsed}`);

  return (
    <div>
      <section>
        <div>
          <Navbar />
        </div>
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
