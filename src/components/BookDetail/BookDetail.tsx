/**Created By Dima H App BookShelf*/
import { useState } from 'react';
import type { Book } from "../../types/book";
import type { user } from "../../types/users.ts";
import StatusPill from "../StatusPill/StatusPill";
import styles from "./BookDetail.module.css";
import type { UserIdBrand, ShelfIdBrand } from "../../types/brand.ts";
import { useDispatch, useSelector } from 'react-redux';
import { removeBookFromShelf } from "../../Store/sliceBookShelf.ts"

type Props = {
  shelfId: ShelfIdBrand;
  book: Book;
  userId: UserIdBrand;
  onClose: () => void;
};

export default function BookDetail({ shelfId, book, userId, onClose }: Props) {
  const entriesUsers = useSelector((state: any) => state.users.mockUsers);
  const BookOwnerName = entriesUsers.find((user: user) => book.ownerId === user.id)?.username;
  const dispatch = useDispatch();
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDeleted, setIsDeleted] = useState(false);

  function onDelete() {
    setIsDeleting(true);
    setTimeout(() => {
      setIsDeleted(true);       // render the confirmation while the book is still "there"
      setTimeout(() => {
        dispatch(removeBookFromShelf({ bookId: book.id, shelfId }));
        onClose();               // unmount happens here, after the user has seen it
      }, 1000);
    }, 500);
  }

  if (isDeleted) {
    return (
      <div >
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
            {userId !== book.ownerId ? (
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