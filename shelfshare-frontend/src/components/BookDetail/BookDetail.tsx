//imports:
import { Link } from "react-router-dom";
import { useLayoutEffect, useRef, useState } from 'react';
import { useAppDispatch, useIsOwnBook } from "../../Store/hooks.ts";

//types
import type { Book } from "../../types/book";
import type { ShelfIdBrand } from "../../types/brand.ts";
import { DEFAULT_BOOK_IMAGE } from "../../constants/images.ts";
import { ALL_BOOKS_SHELF_ID } from "../../constants/shelves.ts";
//store
import { deleteBook, unlinkBookFromShelf, updateBook } from "../../Store/bookActions.ts";
//other components
import StatusPill from "../StatusPill/StatusPill";
import AddOrEditBook from "../AddOrEditBook/AddOrEditBook.tsx";
import ConfirmationMessage from "../ConfirmationMessage/ConfirmationMessage.tsx";
import Modal from "../Modal/Modal.tsx";
import { notifyToast } from "../../utils/toastEvents.ts";
import { focusAfterRemoval } from "../../utils/focusAfterRemoval.ts";
import { formatDate } from "../../utils/formatDate.ts";
//styles
import styles from "./BookDetail.module.css";
import { getFieldErrorMessages, getUiErrorMessage } from "../../api/http.ts";

// Props type definition
type Props = {
  shelfId: ShelfIdBrand;
  book: Book;
  onClose: () => void;
};

export default function BookDetail({ shelfId, book, onClose }: Props) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const isOwnBook = useIsOwnBook(book);
  const BookOwnerName = book.ownerUsername ?? "";

  // Redux dispatch function
  const dispatch = useAppDispatch();
  const [confirmAction, setConfirmAction] = useState<"remove" | "delete" | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const isAllBooks = shelfId === ALL_BOOKS_SHELF_ID;

  useLayoutEffect(() => {
    const title = titleRef.current;
    const context = document.createElement("canvas").getContext("2d");
    if (!title || !context) return;

    const fitTitle = () => {
      const currentTitle = titleRef.current;
      if (!currentTitle) return;

      currentTitle.style.removeProperty("font-size");
      const titleStyle = window.getComputedStyle(currentTitle);
      const availableWidth = currentTitle.clientWidth;
      if (!availableWidth) return;

      const baseFontSize = parseFloat(titleStyle.fontSize);
      context.font = `${titleStyle.fontStyle} ${titleStyle.fontWeight} ${titleStyle.fontSize} ${titleStyle.fontFamily}`;
      const letterSpacing = parseFloat(titleStyle.letterSpacing) || 0;
      const text = currentTitle.textContent ?? "";
      const textWidth = context.measureText(text).width
        + Math.max(0, text.length - 1) * letterSpacing;
      if (textWidth <= availableWidth) return;

      const minFontSize = Math.min(24, baseFontSize);
      const fontSize = Math.max(minFontSize, baseFontSize * availableWidth / textWidth);
      currentTitle.style.fontSize = `${fontSize}px`;
    };

    fitTitle();
    const observer = new ResizeObserver(fitTitle);
    observer.observe(title);
    window.addEventListener("resize", fitTitle);
    document.fonts.ready.then(fitTitle);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", fitTitle);
    };
  }, [book.title]);


  async function onEdit(bookToUpdate: Book) {
    try {
      await dispatch(updateBook({ bookId: book.id, book: bookToUpdate, shelfId })).unwrap();
    } catch (saveError) {
      // The first field message if the server named a field, otherwise the generic message.
      const message = Object.values(getFieldErrorMessages(saveError))[0] ?? getUiErrorMessage(saveError);
      throw new Error(message, { cause: saveError });
    }
    notifyToast("Book changes saved.");
    setIsEditing(false);
  }

  if (isEditing) {
    // Display the AddOrEditBook component for editing the book details
    return (
      <Modal onClose={() => setIsEditing(false)} size="wide" closeOnBackdrop={false} panelClassName={styles.editPanel} ariaLabel="Edit book">
        <AddOrEditBook actionType="edit" book={book} onSave={onEdit} onCancel={() => setIsEditing(false)} />
      </Modal>
    );
  }

  /** Runs the action the user confirmed. The server decides: 409 LAST_SHELF, 404, and so on. */
  async function confirmRemoval() {
    if (!confirmAction || isBusy) return;
    setIsBusy(true);
    try {
      if (confirmAction === "remove") {
        await dispatch(unlinkBookFromShelf({ bookId: book.id, shelfId })).unwrap();
        notifyToast("Book removed from this shelf.");
      } else {
        await dispatch(deleteBook({ bookId: book.id, shelfId })).unwrap();
        notifyToast("Book deleted.");
      }
      onClose();
      focusAfterRemoval("#main-content h1");
    } catch (error) {
      notifyToast(getUiErrorMessage(error), "error");
      setConfirmAction(null);
      setIsBusy(false);
    }
  }

  if (confirmAction) {
    const isRemove = confirmAction === "remove";
    return (
      <ConfirmationMessage
        variant="danger"
        message={isRemove ? `Remove "${book.title}" from this shelf?` : `Delete "${book.title}"?`}
        confirmationMessage={
          isRemove
            ? "The book stays in your library. A book must remain on at least one shelf."
            : "This book and all its shelf links will be removed permanently."
        }
        confirmLabel={isRemove ? "Remove from shelf" : "Delete book"}
        onConfirm={confirmRemoval}
        onCancel={() => setConfirmAction(null)}
      />
    );
  }

  return (
    // Modal overlay for book details
    <Modal onClose={onClose} panelClassName={styles.panel} ariaLabel={`Details for ${book.title}`}>
      {/* Close button to exit the book detail view */}
      <button type="button" className={styles.closeButton} onClick={onClose} aria-label="Close">
        X
      </button>

      {/* Display the book image and status pill */}
      <div className={styles.photoWrap}>
        <img className={styles.photo}
          src={book.photo || DEFAULT_BOOK_IMAGE} alt={book.photo ? `Photo of ${book.title}` : ""} />
        {book.status === "sale" ? (
          <StatusPill status="sale" price={book.price} />
        ) : (
          <StatusPill status={book.status} />
        )}
      </div>

      {/* Display the book's genre, title, author, condition, added date, description, and owner information */}
      <div className={styles.copy}>
        {/* Genre */}
        <p className={styles.eyebrow}>{book.genre.join(", ")}</p>
        {/* Title */}
        <h2 dir="auto" ref={titleRef} className={styles.title}>{book.title}</h2>
        {/* Author */}
        <p className={styles.author}>by <bdi>{book.author}</bdi></p>

        {/* Book's condition and the date it was added */}
        <div className={styles.meta}>
          <span className={styles.metaItem}>
            Condition <b>{book.condition}</b>
          </span>
          {/* Added date */}
          <span className={styles.metaItem}>
            Added <b><time dateTime={book.createdAt}>{formatDate(book.createdAt)}</time></b>
          </span>
        </div>

        {/* Description */}
        <p dir="auto" className={styles.description}>{book.description}</p>

        {/* Owner information */}
        <Link to={`/users/${encodeURIComponent(BookOwnerName)}`} className={styles.ownerStrip} onClick={onClose}>
          <span className={styles.avatarLetter} aria-hidden="true">{BookOwnerName.charAt(0).toUpperCase()}</span>
          <span className={styles.ownerMeta}>
            <small>Offered by</small>
            <strong>@{BookOwnerName}</strong>
          </span>
        </Link>

        <div className={styles.actions}>
          {/* If the current user != owner of the book => show a contact button.
            Otherwise => show options to delete or edit the book. */}
          {!isOwnBook && book.status === "display" ? (
            <p className={styles.unavailableMessage}>This book is on display and isn't available for sale or sharing.</p>
          ) : !isOwnBook ? (
            <Link to={`/users/${encodeURIComponent(BookOwnerName)}/profile`}
              className={styles.contactButton} onClick={onClose}>
              View {BookOwnerName}'s profile
            </Link>
          ) : (
            <>
              <span className={styles.ownerTag}>You</span>
              {!isAllBooks && (
                <button
                  className={`${styles.Button} ${styles.delete}`}
                  onClick={() => setConfirmAction("remove")}
                >
                  Remove from this shelf
                </button>
              )}
              <button
                className={`${styles.Button} ${styles.delete}`}
                onClick={() => setConfirmAction("delete")}
              >
                Delete book
              </button>
              {/* Edit Button */}
              <button
                className={`${styles.Button} ${styles.edit}`}
                onClick={() => setIsEditing(true)}
              >
                Edit Book
              </button>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}