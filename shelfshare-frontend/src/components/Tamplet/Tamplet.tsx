/** Shared page layout that keeps the navbar and sidebar mounted around route content. */
//import
import { useSelector } from "react-redux";
import { selectIsSidbarCollapsed } from "../../Store/sliceSideBar.ts";
import { Outlet } from "react-router-dom";
//other components
import Navbar from "../Navbar/Navbar.tsx";
import Sidebar from "../Sidebar/Sidebar.tsx";
//styles
import styles from "./Tamplet.module.css";

export default function TampletPage() {
  //track sidebar
  const isCollapsed = useSelector(selectIsSidbarCollapsed);

  return (
    <section>
      {/*Nav Bar */}
      <header>
        <Navbar />
      </header>
      {/*Sidebar */}
      <div className={`${styles.gridContainer} ${isCollapsed ? styles.collapsed : ""}`}>
        <Sidebar isCollapsed={isCollapsed} />

        {/**Main */}
                <main className={`${styles.box} ${styles.content}`}>
          <Outlet />
        </main>
      </div>
    </section>
  );
}
