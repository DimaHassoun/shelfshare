
//styles
import styles from './Navbar.module.css';
//imports
import { Link, NavLink } from 'react-router-dom';
import { Compass, BookOpen, ChevronDown, MapIcon } from "lucide-react";
//redux store
import { selectIsSidbarCollapsed, setSidebarCollapsed } from "../../Store/sliceSideBar.ts";
import { useAppDispatch, useAppSelector } from "../../Store/hooks.ts";
import { DEFAULT_PROFILE_IMAGE } from "../../constants/images.ts";
import { selectAuthUser } from "../../Store/sliceAuth.ts";

export default function Navbar() {
  const dispatch = useAppDispatch();
  const authUser = useAppSelector(selectAuthUser);
  const isCollapsed = useAppSelector(selectIsSidbarCollapsed);
  const username = authUser?.username ?? "Profile";

  return (
    <nav className={styles.nav} aria-label="Main">
      <div className={styles.left}>
        <button
          type="button"
          className={styles.toggleButton}
          onClick={() => dispatch(setSidebarCollapsed(!isCollapsed))}
          aria-label="Toggle sidebar"
          aria-expanded={!isCollapsed}
          aria-controls="app-sidebar"
        >
          {isCollapsed ? "☰" : "✕"}
        </button>
        {/* The label stays when the brand text is hidden on phones */}
        <Link to="/library" className={styles.brand} aria-label="ShelfShare home">
          <span className={styles.logoBox}>
            <BookOpen size={18} strokeWidth={2.4} aria-hidden="true" />
          </span>
          <span className={styles.brandName}>ShelfShare</span>
        </Link>
      </div>

      <ul className={styles.links}>
        <li>
          <NavLink to="/discover" end className={({ isActive }) => `${styles.linkButton} ${isActive ? styles.active : ""}`}>
            <Compass size={17} aria-hidden="true" />
            <span>Discover</span>
          </NavLink>
        </li>
        <li>
          <NavLink to="/library" end className={({ isActive }) => `${styles.linkButton} ${isActive ? styles.active : ""}`}>
            <BookOpen size={17} aria-hidden="true" />
            <span>My library</span>
          </NavLink>
        </li>
        <li>
          <NavLink to="/guide-page" end className={({ isActive }) => `${styles.linkButton} ${isActive ? styles.active : ""}`}>
            <MapIcon size={17} aria-hidden="true" />
            <span>Guide</span>
          </NavLink>
        </li>
      </ul>

      <div className={styles.right}>
        <Link to="/settings/privacy" className={styles.accountButton} aria-label={`${username}, privacy settings`}>
          <img src={DEFAULT_PROFILE_IMAGE} alt="" />
          <span>{username}</span>
          <ChevronDown size={15} aria-hidden="true" />
        </Link>
      </div>
    </nav>
  )
}
