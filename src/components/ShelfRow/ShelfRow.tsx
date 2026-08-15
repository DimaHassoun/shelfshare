/**Created By Dima H App BookShelf*/
import BookCard from "../BookCard/BookCard.tsx";
import type { Shelf } from "../../types/shelf.ts";
import type { Book } from "../../types/book";
import styles from "./ShelfRow.module.css";
import type { UserIdBrand } from "../../types/brand.ts";
import { useSelector } from "react-redux";
import { selectBookCount } from "../../Store/sliceBookShelf.ts";

type Props = {
  books: Book[];
  bookshelf: Shelf;
  UserId: UserIdBrand;
};

export default function ShelfRow({ books, bookshelf, UserId }: Props) {
  const count = useSelector((state: any) => selectBookCount(state, bookshelf.id));

  return (
    <section className={styles.section}>
      <div className={styles.heading}>
        <div>
          <span className={styles.kicker}>count: {count}</span>
          <h2 className={styles.title}>{bookshelf.name}</h2>
          <h2 className={styles.title}>{UserId === bookshelf.ownerId ? "Me" : bookshelf.ownerId}</h2>
        </div>
      </div>
      <div className={styles.grid}>
        {books.length ? (
          books.map((book) => (
            <div className={styles.slot} key={book.id}>
              <BookCard book={book} shelfId={bookshelf.id} UserId={UserId} />
            </div>
          ))
        ) : (
          <div className={styles.emptyShelf}>This shelf is waiting for a book.</div>
        )}
      </div>

      <div className={styles.woodShelf}>
        <span />
        <span />
      </div>
    </section>
  );
}
