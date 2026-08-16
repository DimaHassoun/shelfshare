/* *Created By Dima H App BookShelf */
import styles from './Navbar.module.css';
import { Compass, BookOpen, ChevronDown, LogOut } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { setSidebarCollapsed } from "../../Store/sliceSideBar.ts";
import { NavLink } from 'react-router-dom';

type NavbarProps = {
  activeView?: NavView;
};
type NavView = "discover" | "library";

export default function Navbar({ activeView }: NavbarProps) {
  const dispatch = useDispatch();
  const isCollapsed = useSelector((state: any) => state.sidebar.isCollapsed);

  return (
    <nav className={styles.nav}>
      <div className={styles.left}>
        <button
          className={styles.toggleButton}
          onClick={() => dispatch(setSidebarCollapsed(!isCollapsed))}
          aria-label="Toggle sidebar"
        >
          {isCollapsed ? "☰" : "✕"}
        </button>

        <button
          type="button"
          className={styles.brand}
        >
          <span className={styles.logoBox}>
            <BookOpen size={18} strokeWidth={2.4} />
          </span>
          <span className={styles.brandName}>ShelfShare</span>
        </button>
      </div>

      <ul className={styles.links}>
        <li>
          <NavLink
            to="/discover"
            end
            className={({ isActive }) => `${styles.linkButton} ${isActive ? styles.active : ""}`}
          >
            <Compass size={17} />
            <span>Discover</span>
          </NavLink>
        </li>
        <li>
          <NavLink
            to="/"
            end
            className={({ isActive }) => `${styles.linkButton} ${isActive ? styles.active : ""}`}
          >
            <BookOpen size={17} />
            <span>My library</span>
          </NavLink>
        </li>
      </ul>

      <div className={styles.right}>
        <button
          type="button"
          className={styles.accountButton}
        >
          <img src="https://images3.penguinrandomhouse.com/author/2157592" alt="userName" />
          <span>userName</span>
          <ChevronDown size={15} />
        </button>

        <button
          type="button"
          className={styles.logoutButton}
          title="Log out"
          aria-label="Log out"
        >
          <LogOut size={17} />
        </button>
      </div>
    </nav>
  )
}
