/**Created By Dima H App BookShelf*/

//imports:
import { useState } from 'react';

import { useDispatch, useSelector } from 'react-redux';

//types
import type { Book } from "../../types/book";
import type { UserIdBrand, ShelfIdBrand } from "../../types/brand.ts";
import type { user } from "../../types/users.ts";
//store
import { removeBookFromShelf, UpdateBookShelfLink } from "../../Store/sliceBookShelf.ts"
import { removeBook, updateBook } from "../../Store/sliceBook.ts";
import { getUserInfoById } from "../../Store/sliceUsers.ts";
//other components
import StatusPill from "../StatusPill/StatusPill";
import AddOrEditBook from "../AddOrEditBook/AddOrEditBook.tsx";
import ConfirmationMessage from "../ConfirmationMessage/ConfirmationMessage.tsx";
//styles
import styles from "./BookDetail.module.css";

// Constants
const DEFAULT_BOOK_IMAGE = "/default-book.svg";

type BookDetailState = {
  users: {
    mockUsers: user[];
  };
};

// Props type definition
type Props = {
  shelfId: ShelfIdBrand;
  book: Book;
  userId: UserIdBrand;
  onClose: () => void;
};

export default function BookDetail({ shelfId, book, userId, onClose }: Props) {
  // Get the book owner's information from the Redux store
  const bookOwner = useSelector((state: BookDetailState) =>
    getUserInfoById(state.users, book.ownerId),
  );
  const BookOwnerName = bookOwner?.username;

  // Redux dispatch function
  const dispatch = useDispatch();
  const [isDeleteConfirmationOpen, setIsDeleteConfirmationOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);


  function onEdit(updatedBook: Book, updatedShelfId?: ShelfIdBrand) {
    dispatch(updateBook(updatedBook));
    if (updatedShelfId && updatedShelfId !== shelfId) {
      dispatch(UpdateBookShelfLink({
        bookId: updatedBook.id,
        oldShelfId: shelfId,
        newShelfId: updatedShelfId,
      }));
    }
    setIsEditing(false);
  }

  if (isEditing) {
    // Display the AddOrEditBook component for editing the book details
    return (
      <div className={styles.overlay}>
        <article className={styles.editPanel}>
          <AddOrEditBook actionType="edit" ownerId={userId} book={book} BookShelfId={shelfId} onSave={onEdit} onCancel={() => setIsEditing(false)} />
        </article>
      </div>
    );
  }

  function onDelete() {
    setIsDeleteConfirmationOpen(true);
  }

  function Delete() {
    //figuer out if the book is in the "all-books" shelf or a specific shelf and handle deletion accordingly
    dispatch(removeBookFromShelf({ bookId: book.id, shelfId }));
    // If the book is in the "all-books" shelf, remove it from the store as well
    if (shelfId === ("all-books" as ShelfIdBrand)) {
      dispatch(removeBook(book.id));
    }
    setIsDeleteConfirmationOpen(false);
    onClose();
  }

  if (isDeleteConfirmationOpen) {
    {/* Confirmation message for deleting the book */ }
    return (
      <ConfirmationMessage
        actionType="Danger"
        message={`Delete "${book.title}"?`}
        confirmationMessage={(shelfId === ("all-books" as ShelfIdBrand)) ? ("This book will be removed permanently.") : ("This book will be removed from your shelf permanently.")}
        confirmLabel="Delete book"
        onConfirm={Delete}
        affirmationMessage="✓ Book Deleted"
        onCancel={() => setIsDeleteConfirmationOpen(false)}
      />)
  }

  return (
    // Modal overlay for book details
    <div className={styles.overlay} onMouseDown={onClose}>
      <div className={styles.panel} onMouseDown={(e) => e.stopPropagation()}>
        {/* Close button to exit the book detail view */}
        <button className={styles.closeButton} onClick={onClose}>
          X
        </button>

        {/* Display the book image and status pill */}
        <div className={styles.photoWrap}>
          <img className={styles.photo}
            src={book.photo || DEFAULT_BOOK_IMAGE} alt={`Photo of ${book.title}`} />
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
          <h2 className={styles.title}>{book.title}</h2>
          {/* Author */}
          <h3 className={styles.author}>by {book.author}</h3>

          {/* Book's condition and the date it was added */}
          <div className={styles.meta}>
            <span className={styles.metaItem}>
              Condition <b>{book.condition}</b>
            </span>
            {/* Added date */}
            <span className={styles.metaItem}>
              Added <b>{book.createdAt}</b>
            </span>
          </div>

          {/* Description */}
          <p className={styles.description}>{book.description}</p>

          {/* Owner information */}
          <div className={styles.ownerStrip}>
            <div className={styles.avatarLetter}>{BookOwnerName?.[0]}</div>
            <div className={styles.ownerMeta}>
              <small>Offered by</small>
              <strong>{BookOwnerName}</strong>
            </div>
          </div>

          <div className={styles.actions}>
            {/* If the current user != owner of the book => show a contact button.
            Otherwise => show options to delete or edit the book. */}
            {userId !== book.ownerId && book.status === "display" ? (
              <p className={styles.unavailableMessage}>This book is on display and isn't available for sale or sharing.</p>
            ) : userId !== book.ownerId ? (
              <button className={styles.contactButton}>{`Contact ${BookOwnerName}`}</button>
            ) : (
              <>
                <span className={styles.ownerTag}>Your book</span>
                {/* Delete Button*/}
                <button
                  className={`${styles.Button} ${styles.delete}`}
                  onClick={onDelete}
                  disabled={isDeleteConfirmationOpen}
                >
                  Delete Book
                </button>
                {/* Edit Button */}
                <button
                  className={`${styles.Button} ${styles.edit}`}
                  onClick={() => setIsEditing(true)}
                  disabled={isEditing}
                >
                  Edit Book
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}