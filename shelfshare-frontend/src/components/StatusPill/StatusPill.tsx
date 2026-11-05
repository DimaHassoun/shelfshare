/**pill design*/
//types
import type { StatusPillProps } from "../../types/statusPillProps";
//styles
import styles from "./StatusPill.module.css";

export default function StatusPill(props: StatusPillProps) {
  if (props.status === "sale") {
    return (
      <span className={`${styles.pill} ${styles.sale}`}>
        {props.price}
      </span>
    );
  }

  if (props.status === "display") {
    return (
      <span className={`${styles.pill} ${styles.display}`}>
        Display only
      </span>
    );
  }

  return (
    <span className={`${styles.pill} ${styles.free}`}>
      {props.status}
    </span>
  );
}