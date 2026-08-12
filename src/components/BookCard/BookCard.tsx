import type { Book } from "../../types/book";
import StatusPill from "../StatusPill/StatusPill";
import styles from "./BookCard.module.css"

/* This is Book card class where book info are displayed in card */
type Props = { book: Book };

export default function BookCard({ book }: Props) {
  // simple random tilt between -10 and 10 degrees for a visual effect
  const tilt = Math.floor(Math.random() * 21) - 10;

  return (
    <div className={styles.card} style={{ "--tilt": `${tilt}deg` } as React.CSSProperties}>
      <span className={styles.imageWrap} >
        <img src={book.photo} alt={book.title} className={styles.image} />
      <StatusPill status={book.status} price={book.price ?? ""} />
      </span>
      <div className={styles.info}>
        <strong className={styles.title}>{book.title}</strong>
        <small className={styles.author}>{book.author}</small>
      </div>
    </div>
  );
}
