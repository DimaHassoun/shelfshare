import { useState } from 'react';
import type { Book } from "../../types/book";
import BookDetail from "../BookDetail/BookDetail";
import StatusPill from "../StatusPill/StatusPill";
import type { bookShelf } from "../../types/bookShelf.ts";
import styles from "./BookCard.module.css"

/* This is Book card class where book info are displayed in card */
type Props = {
  book: Book;
  shelfId: string;
  Me: string;
  theRelationship: bookShelf[];
  setBookShelfs: (shelfs: bookShelf[]) => void;
};

export default function BookCard({ book, shelfId, Me, theRelationship, setBookShelfs }: Props) {
  const [showDetail, setShowDetail] = useState(false);
  // simple random tilt between -10 and 10 degrees for a visual effect
  const tilt = Math.floor(Math.random() * 21) - 10;

  function handleClicks() {
    setShowDetail(true);
  }

  function closeDetail() {
    setShowDetail(false);
  }

  return (
    <>
      <div className={styles.card} onClick={handleClicks} style={{ "--tilt": `${tilt}deg` } as React.CSSProperties}>
        <span className={styles.imageWrap} >
          <img src={book.photo} alt={book.title} className={styles.image} />
          {book.status === "sale" ? (
            <StatusPill status="sale" price={book.price} />
          ) : (
            <StatusPill status="free" />
          )}
        </span>
        <div className={styles.info}>
          <strong className={styles.title}>{book.title}</strong>
          <small className={styles.author}>{book.author}</small>
        </div>
      </div>

      {showDetail && (
        <div className={styles.modalOverlay} onClick={closeDetail}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <BookDetail
              shelfId={shelfId}
              me={Me}
              book={book}
              theRelationship={theRelationship}
              onClose={closeDetail}
              setBookShelfs={setBookShelfs}
            />
          </div>
        </div>
      )}
    </>
  );
}
