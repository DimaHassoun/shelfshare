//imports
//styles
import styles from './Navbar.module.css';

import { NavLink, useNavigate } from 'react-router-dom';
import { Compass, BookOpen, ChevronDown } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
//redux store
import { setSidebarCollapsed } from "../../Store/sliceSideBar.ts";
import { getUserInfoById } from "../../Store/sliceUsers.ts";
//types
import type { UserIdBrand } from "../../types/brand.ts";

const DEFAULT_PROFILE_IMAGE = "/default-profile.svg";

export default function Navbar() {
  //redux
  const dispatch = useDispatch();
  //sidebar
  const isCollapsed = useSelector((state: any) => state.sidebar.isCollapsed);
  //navigate
  const navigate = useNavigate();

  const currentUser = useSelector((state: any) =>
    getUserInfoById(state.users, "1" as UserIdBrand),
  );

  return (
    <nav className={styles.nav}>
      <div className={styles.left}>
        {/*sidebar button */}
        <button
          className={styles.toggleButton}
          onClick={() => dispatch(setSidebarCollapsed(!isCollapsed))}
          aria-label="Toggle sidebar"
        >
          {isCollapsed ? "☰" : "✕"}
        </button>
        {/*app logo */}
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
        {/*Discover */}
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
        {/*My library */}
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

      {/*Profile */}
      <div className={styles.right}>
        <button
          type="button"
          className={styles.accountButton}
          onClick={() => navigate("/profile")}
          aria-label="Open profile"
        >
          <img src={currentUser?.image || DEFAULT_PROFILE_IMAGE} alt={currentUser?.Fname ?? "Profile"} />
          <span>{currentUser?.username ?? "Profile"}</span>
          <ChevronDown size={15} />
        </button>

      </div>
    </nav>
  )
}
