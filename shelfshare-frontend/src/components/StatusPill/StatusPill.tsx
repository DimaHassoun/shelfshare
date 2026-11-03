/**pill design*/
//types
import type { StatusPillProps } from "../../types/statusPillProps";
//styles
import styles from "./StatusPill.module.css";

export default function StatusPill(props: StatusPillProps) {
  /* Render the status pill based on the status prop 
  * The pill will have different styles and content based on whether the status is "free" or "sale". */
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