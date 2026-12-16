import styles from "./Spinner.module.css";

type Props = { size?: number };

/** Small rotating ring. It takes the text color of its parent and is hidden from screen readers (the text next to it says what is happening). */
export default function Spinner({ size = 16 }: Props) {
  return <span className={styles.spinner} style={{ width: size, height: size }} aria-hidden="true" />;
}