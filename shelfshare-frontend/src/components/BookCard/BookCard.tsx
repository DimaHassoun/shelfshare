/* *Created By Dima H App BookShelf */

//** This is Book card class where book info are displayed in card **/

//imports:
import { useState } from 'react';
import { MoreHorizontal } from "lucide-react";
//types
import type { Book } from "../../types/book";
import type { ShelfIdBrand, UserIdBrand } from "../../types/brand.ts"
//other components
import BookDetail from "../BookDetail/BookDetail";
import StatusPill from "../StatusPill/StatusPill";
import MoveBookDialog from "../MoveBookDialog/MoveBookDialog.tsx";
//styles
import styles from "./BookCard.module.css"

// Constants
const DEFAULT_BOOK_IMAGE = "/default-book.svg";

// Props type definition
type Props = {
  book: Book;
  shelfId: ShelfIdBrand;
};

// BookCard component definition
export default function BookCard({ book, shelfId }: Props) {

  const [showDetail, setShowDetail] = useState(false);
  const [showMoveDialog, setShowMoveDialog] = useState(false);

  //for deostration purposes.--------------------------------------------------------------------
  const currentUserId = "1" as UserIdBrand;

  // simple random tilt between -10 and 10 degrees for a visual effect
  const tilt = Math.floor(Math.random() * 21) - 10;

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
        onClick={handleClicks} /* Handle click to show book details */
        /* Apply the tilt effect using inline styles  */
        style={{ "--tilt": `${tilt}deg` } as React.CSSProperties}>

        {/* check if user is the owner of the books:
      then display the move button (3 dots)*/}
        {book.ownerId === currentUserId && <button type="button" className={styles.moreButton} onClick={(event) => { event.stopPropagation(); setShowMoveDialog(true); }} aria-label={`Move ${book.title}`}>
          <MoreHorizontal size={18} />
        </button>}

        {/* Display the book image and status pill */}
        <span className={styles.imageWrap} >
          <img src={book.photo || DEFAULT_BOOK_IMAGE} alt={book.title} className={styles.image} />
          {book.status === "sale" ? (
            <StatusPill status="sale" price={book.price} />
          ) : (
            <StatusPill status={book.status} />
          )}
        </span>

        {/* Display the book title and author */}
        <div className={styles.info}>
          <strong className={styles.title}>{book.title}</strong>
          <small className={styles.author}>{book.author}</small>
        </div>

      </div>

      {/* Modal overlay for book details */}
      {showDetail && (
        <div className={styles.modalOverlay} onClick={closeDetail}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <BookDetail
              shelfId={shelfId}
              userId={currentUserId}
              book={book}
              onClose={closeDetail} //pass the closeDetail function to the BookDetail component to handle closing the modal
            />
          </div>
        </div>
      )}

      {/* Move Book Dialog */}
      {showMoveDialog && <MoveBookDialog book={book} currentShelfId={shelfId} ownerId={currentUserId} onClose={() => setShowMoveDialog(false)} />}
    </>
  );
}
