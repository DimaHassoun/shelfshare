/**Created By Dima H App BookShelf*/
import type { StatusPillProps } from "../../types/statusPillProps";
import styles from "./StatusPill.module.css";

export default function StatusPill(props: StatusPillProps) {
  if (props.status === "free") {
    return (
      <span className={`${styles.pill} ${styles.free}`}>
        {props.status}
      </span>
    );
  } else {
    return (
      <span className={`${styles.pill} ${styles.sale}`}>
        {props.price}
      </span>
    );
  }
}