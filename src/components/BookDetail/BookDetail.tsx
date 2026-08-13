import { useState } from 'react';
import type { Book } from "../../types/book";
import StatusPill from "../StatusPill/StatusPill";
import { mockUsers } from "../../data/mockUsers";
import styles from "./BookDetail.module.css";
import type { bookShelf } from "../../types/bookShelf.ts";

type Props = {
  shelfId: string;
  book: Book;
  me: string;
  onClose: () => void;
  theRelationship: bookShelf[];
  setBookShelfs: (shelfs: bookShelf[]) => void;
};

export default function BookDetail({ shelfId, book, me, onClose, theRelationship, setBookShelfs }: Props) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDeleted, setIsDeleted] = useState(false);

  function onDelete() {
    setIsDeleting(true);
    setTimeout(() => {
      const updatedShelves = theRelationship.filter(
        (bs) => !(bs.bookId === book.id && bs.shelfId === shelfId)
      );
      setBookShelfs(updatedShelves);
      setIsDeleted(true);
      setTimeout(() => onClose(), 1500);
    }, 500);
  }

  const BookOwnerName = mockUsers.find((user) => book.ownerId === user.id)?.username;

  if (isDeleted) {
    return (
      <div className={styles.overlay}>
        <article className={styles.deletedContainer}>
          <h2 className={styles.deletedTitle}>✓ Book Deleted</h2>
          <p>This book has been removed from your shelf.</p>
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
          <img className={styles.photo} src={book.photo} alt={`Photo of ${book.title}`} />
          {book.status === "sale" ? (
            <StatusPill status="sale" price={book.price} />
          ) : (
            <StatusPill status="free" />
          )}
        </div>

        <div className={styles.copy}>
          <p className={styles.eyebrow}>{book.genre}</p>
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
            {me !== book.ownerId ? (
              <button className={styles.contactButton}>{`Contact ${BookOwnerName}`}</button>
            ) : (
              <>
                <span className={styles.ownerTag}>Your book</span>
                <button
                  className={styles.deleteButton}
                  onClick={onDelete}
                  disabled={isDeleting}
                >
                  {isDeleting ? "Deleting..." : "Delete Book"}
                </button>
              </>
            )}
          </div>
        </div>
      </article>
    </div>
  );
}