/* *Created By Dima H App BookShelf */
import styles from './Navbar.module.css';
import { Compass, BookOpen, ChevronDown, LogOut } from "lucide-react";

type NavbarProps = {
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
  activeView?: NavView;
};
type NavView = "discover" | "library";
export default function Navbar({ isCollapsed, setIsCollapsed ,activeView}: NavbarProps) {
  return (
    <nav className={styles.nav}>
        <div className={styles.left}>
          <button className={styles.toggleButton}

            onClick={() => setIsCollapsed(!isCollapsed)}
            aria-label="Toggle sidebar"
          >
            {isCollapsed ? "☰" : "✕"}
          </button>


          <button
          type="button"
          className={styles.brand}>
          <span className={styles.logoBox}>
            <BookOpen size={18} strokeWidth={2.4} />
          </span>
          <span className={styles.brandName}>ShelfShare</span>
        </button>
      </div>

      <ul className={styles.links}>
        <li>
          <button
            type="button"
            className={`${styles.linkButton} ${
              activeView === "discover" ? styles.active : ""
            }`}>
            <Compass size={17} /> Discover
          </button>
        </li>
        <li>
          <button
            type="button"
            className={`${styles.linkButton} ${
              activeView === "library" ? styles.active : ""
            }`}>
            <BookOpen size={17} /> My library
          </button>
        </li>
      </ul>

      <div className={styles.right}>

        <button
          type="button"
          className={styles.accountButton}>
           <img src="https://images3.penguinrandomhouse.com/author/2157592" alt="userName" /> 
          <span>userName</span>
          <ChevronDown size={15} />
        </button>
        
        <button
          type="button"
          className={styles.logoutButton}
          title="Log out"
          aria-label="Log out">
          <LogOut size={17} />
        </button>
      </div>
    </nav>
  )
}
