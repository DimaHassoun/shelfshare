/* *Created By Dima H App BookShelf */
import { useState } from 'react';
import { MoreHorizontal } from "lucide-react";
import type { Book } from "../../types/book";
import BookDetail from "../BookDetail/BookDetail";
import StatusPill from "../StatusPill/StatusPill";

import styles from "./BookCard.module.css"
import type { ShelfIdBrand, UserIdBrand } from "../../types/brand.ts"
import MoveBookDialog from "../MoveBookDialog/MoveBookDialog.tsx";

const DEFAULT_BOOK_IMAGE = "/default-book.svg";

/* This is Book card class where book info are displayed in card */
type Props = {
  book: Book;
  shelfId: ShelfIdBrand;
};

export default function BookCard({ book, shelfId }: Props) {
  const [showDetail, setShowDetail] = useState(false);
  const [showMoveDialog, setShowMoveDialog] = useState(false);
  const currentUserId = "1" as UserIdBrand;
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
        {book.ownerId === currentUserId && <button type="button" className={styles.moreButton} onClick={(event) => { event.stopPropagation(); setShowMoveDialog(true); }} aria-label={`Move ${book.title}`}>
          <MoreHorizontal size={18} />
        </button>}
        <span className={styles.imageWrap} >
          <img src={book.photo || DEFAULT_BOOK_IMAGE} alt={book.title} className={styles.image} />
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
              userId={currentUserId}
              book={book}
              onClose={closeDetail}
            />
          </div>
        </div>
      )}
      {showMoveDialog && <MoveBookDialog book={book} currentShelfId={shelfId} ownerId={currentUserId} onClose={() => setShowMoveDialog(false)} />}
    </>
  );
}
