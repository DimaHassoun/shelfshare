/**Created By Dima H App BookShelf*/
import { useState } from 'react';
import type { Book } from "../../types/book";
import StatusPill from "../StatusPill/StatusPill";
import styles from "./BookDetail.module.css";
import type { UserIdBrand, ShelfIdBrand } from "../../types/brand.ts";
import { useDispatch, useSelector } from 'react-redux';
import { removeBookFromShelf } from "../../Store/sliceBookShelf.ts"
import { removeBook, updateBook } from "../../Store/sliceBook.ts";
import { getUserInfoById } from "../../Store/sliceUsers.ts";
import AddOrEditBook from "../AddOrEditBook/AddOrEditBook.tsx";
import ConfirmationMessage from "../ConfirmationMessage/ConfirmationMessage.tsx";

type Props = {
  shelfId: ShelfIdBrand;
  book: Book;
  userId: UserIdBrand;
  onClose: () => void;
};

const DEFAULT_BOOK_IMAGE = "/default-book.svg";
export default function BookDetail({ shelfId, book, userId, onClose }: Props) {
  const bookOwner = useSelector((state: any) =>
    getUserInfoById(state.users, book.ownerId),
  );
  const BookOwnerName = bookOwner?.username;
  const dispatch = useDispatch();
  const [isDeleteConfirmationOpen, setIsDeleteConfirmationOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isEdited, setIsEdited] = useState(false);



  function onDelete() {
    setIsDeleteConfirmationOpen(true);
  }

  function confirmDelete() {
    dispatch(removeBookFromShelf({ bookId: book.id, shelfId }));
    if (shelfId === ("all-books" as ShelfIdBrand)) {
      dispatch(removeBook(book.id));
    }
    setIsDeleteConfirmationOpen(false);
    onClose();
  }

  function onEdit(updatedBook: Book) {
    dispatch(updateBook(updatedBook));
    setIsEdited(true);
  }

  if (isEdited) {
    return (
      <div >
        <article className={styles.deletedOrEditedContainer}>
          <h2 className={`${styles.title} ${styles.editedTitle}`}>✓ Book Updated</h2>
          <p>This book has been updated on your shelf.</p>
        </article>
      </div>
    );
  }

  if (isEditing) {
    return (
      <div className={styles.overlay}>
        <article className={styles.editPanel}>
          <AddOrEditBook ownerId={userId} book={book} onSave={onEdit} onCancel={() => setIsEditing(false)} />
        </article>
      </div>
    );
  }

  return (
    <div className={styles.overlay} onMouseDown={onClose}>
      <article className={styles.panel} onMouseDown={(e) => e.stopPropagation()}>
        <button className={styles.closeButton} onClick={onClose}>
          X
        </button>

        <div className={styles.photoWrap}>
          <img className={styles.photo} src={book.photo || DEFAULT_BOOK_IMAGE} alt={`Photo of ${book.title}`} />
          {book.status === "sale" ? (
            <StatusPill status="sale" price={book.price} />
          ) : (
            <StatusPill status="free" />
          )}
        </div>

        <div className={styles.copy}>
          <p className={styles.eyebrow}>{book.genre.join(", ")}</p>
          <h2 className={styles.title}>{book.title}</h2>
          <h3 className={styles.author}>by {book.author}</h3>

          <div className={styles.meta}>
            <span className={styles.metaItem}>
              Condition <b>{book.condition}</b>
            </span>
            <span className={styles.metaItem}>
              Added <b>{book.createdAt}</b>
            </span>
          </div>

          <p className={styles.description}>{book.description}</p>

          <div className={styles.ownerStrip}>
            <div className={styles.avatarLetter}>{BookOwnerName?.[0]}</div>
            <div className={styles.ownerMeta}>
              <small>Offered by</small>
              <strong>{BookOwnerName}</strong>
            </div>
          </div>

          <div className={styles.actions}>
            {userId !== book.ownerId ? (
              <button className={styles.contactButton}>{`Contact ${BookOwnerName}`}</button>
            ) : (
              <>
                <span className={styles.ownerTag}>Your book</span>
                <button
                  className={`${styles.Button} ${styles.delete}`}
                  onClick={onDelete}
                  disabled={isDeleteConfirmationOpen}
                >
                  Delete Book
                </button>
                <button
                  className={`${styles.Button} ${styles.edit}`}
                  onClick={() => setIsEditing(true)}
                  disabled={isEditing}
                >
                  {isEditing ? "Editing..." : "Edit Book"}
                </button>
              </>
            )}
          </div>
        </div>
      </article>
      {isDeleteConfirmationOpen && <ConfirmationMessage
        message={`Delete "${book.title}"?`}
        confirmationMessage={(shelfId === ("all-books" as ShelfIdBrand)) ? ("This book will be removed permanently.") : ("This book will be removed from your shelf permanently.")}
        confirmLabel="Delete book"
        onConfirm={confirmDelete}
        onCancel={() => setIsDeleteConfirmationOpen(false)}
      />}
    </div>
  );
}