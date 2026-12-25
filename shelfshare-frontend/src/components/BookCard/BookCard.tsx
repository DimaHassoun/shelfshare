/* *Created By Dima H App BookShelf */

//** This is Book card class where book info are displayed in card **/

//imports:
import { useState } from 'react';
import { ArrowRightLeft } from "lucide-react";
//types
import type { Book } from "../../types/book";
import type { ShelfIdBrand } from "../../types/brand.ts"
import { useIsOwnBook } from "../../Store/hooks.ts";
import { DEFAULT_BOOK_IMAGE } from "../../constants/images.ts";
import { ALL_BOOKS_SHELF_ID } from "../../constants/shelves.ts";
//other components
import BookDetail from "../BookDetail/BookDetail";
import StatusPill from "../StatusPill/StatusPill";
import MoveBookDialog from "../MoveBookDialog/MoveBookDialog.tsx";
//styles
import styles from "./BookCard.module.css"

// Props type definition
type Props = {
  book: Book;
  shelfId: ShelfIdBrand;
};

// BookCard component definition
export default function BookCard({ book, shelfId }: Props) {

  const [showDetail, setShowDetail] = useState(false);
  const [showMoveDialog, setShowMoveDialog] = useState(false);

  const isOwnBook = useIsOwnBook(book);
  const isAllBooks = shelfId === ALL_BOOKS_SHELF_ID;

  // simple random tilt between -10 and 10 degrees for a visual effect
  const [tilt] = useState(() => Math.floor(Math.random() * 21) - 10);

  // Handle click to show book details
  function handleClicks() {
    setShowDetail(true);
  }
  // Handle closing the book detail modal
  function closeDetail() {
    setShowDetail(false);
  }

  return (
    <>
      {/*The main card container with click handler and tilt effect */}
      <div className={styles.card}
        /* Apply the tilt effect using inline styles  */
        style={{ "--tilt": `${tilt}deg` } as React.CSSProperties}>

        {/* A real button that covers the card, so it works with mouse and keyboard */}
        <button type="button" className={styles.openButton} onClick={handleClicks}
          aria-label={`Open details for ${book.title} by ${book.author}`} />

        {/* check if user is the owner of the books:
      then display the move button (3 dots)*/}
        {isOwnBook && !isAllBooks && <button type="button" className={styles.moreButton} onClick={() => setShowMoveDialog(true)} aria-label={`Move ${book.title}`}>
          <ArrowRightLeft size={14} aria-hidden="true" />
        </button>}

        {/* Display the book image and status pill */}
        <span className={styles.imageWrap} >
          {/* Decorative: the title is already written below */}
          <img src={book.photo || DEFAULT_BOOK_IMAGE} alt="" className={styles.image} />
          {book.status === "sale" ? (
            <StatusPill status="sale" price={book.price} />
          ) : (
            <StatusPill status={book.status} />
          )}
        </span>

        {/* Display the book title and author */}
        <div className={styles.info}>
          <strong dir="auto" className={styles.title}>{book.title}</strong>
          <small dir="auto" className={styles.author}>{book.author}</small>
        </div>

      </div>

      {showDetail && (
        <BookDetail
          shelfId={shelfId}
          book={book}
          onClose={closeDetail}
        />
      )}

      {/* Move Book Dialog */}
      {showMoveDialog && !isAllBooks && <MoveBookDialog book={book} currentShelfId={shelfId} onClose={() => setShowMoveDialog(false)} />}
    </>
  );
}
