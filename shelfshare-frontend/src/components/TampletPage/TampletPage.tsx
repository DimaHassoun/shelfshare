//import
import { useSelector } from "react-redux";
import { selectIsSidbarCollapsed } from "../../Store/sliceSideBar.ts";
//other components
import Navbar from "../../components/Navbar/Navbar.tsx";
import Sidebar from "../../components/Sidebar/Sidebar.tsx";
//styles
import styles from "./TampletPage.module.css";

// props type definition
//takes bage inside for the main
type Props = {
  children: React.ReactNode;
};

export default function TampletPage({ children }: Props) {
  //track sidebar
  const isCollapsed = useSelector(selectIsSidbarCollapsed);
  console.log(`Is the sidebar collapsed (F/T):${isCollapsed}`);

  return (
    <div>
      <section>
        {/*Nav Bar */}
        <div>
          <Navbar />
        </div>
        {/*Sidebar */}
        <div className={`${styles.gridContainer} ${isCollapsed ? styles.collapsed : ""}`}>
          <Sidebar isCollapsed={isCollapsed} />

          {/**Main */}
          <main className={`${styles.box} ${styles.content}`}>
            {children}
          </main>
        </div>
      </section>

    </div>
  );
}
