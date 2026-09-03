/**Created By Dima H App BookShelf*/
import BookCard from "../BookCard/BookCard.tsx";
import type { Shelf } from "../../types/shelf.ts";
import type { Book } from "../../types/book";
import styles from "./ShelfRow.module.css";
import type { UserIdBrand } from "../../types/brand.ts";
import SeeAllButton from "../SeeAllButton/SeeAllButten.tsx";
import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { selectBookCount } from "../../Store/sliceBookShelf.ts";

type Props = {
  books: Book[];
  bookshelf: Shelf;
  UserId?: UserIdBrand;
  FullVisible?: boolean;
};

export default function ShelfRow({ books, bookshelf, UserId, FullVisible }: Props) {
  const count = useSelector((state: any) => selectBookCount(state, bookshelf.id));
  const gridRef = useRef<HTMLDivElement>(null);
  const [visibleBookCount, setVisibleBookCount] = useState(books.length);
  const hasMoreBooks = visibleBookCount < books.length;

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;

    const updateVisibleBookCount = () => {
      const styles = getComputedStyle(grid);
      const gap = parseFloat(styles.columnGap) || 0;
      const cardWidth = 200;
      const actionWidth = 120;
      const availableWidth = grid.clientWidth - grid.clientLeft;
      const bookCount = Math.max(
        1,
        Math.floor((availableWidth + gap - actionWidth - gap) / (cardWidth + gap)),
      );

      setVisibleBookCount(Math.min(books.length, bookCount));
    };

    updateVisibleBookCount();
    const observer = new ResizeObserver(updateVisibleBookCount);
    observer.observe(grid);

    return () => observer.disconnect();
  }, [books.length]);

  const visibleBooks = books.slice(0, visibleBookCount);

  return (
    <section className={styles.section}>
      <div className={styles.heading}>
        <div>
          <span className={styles.kicker}>count: {count}</span>
          <h2 className={styles.title}>{bookshelf.name}</h2>
          <h2 className={styles.title}>{UserId === bookshelf.ownerId ? "Me" : bookshelf.ownerId}</h2>
        </div>
      </div>
      <div className={styles.grid} ref={gridRef}>
        {books.length ? (
          visibleBooks.map((book) => (
            <div className={styles.slot} key={book.id}>
              <BookCard book={book} shelfId={bookshelf.id}  />
            </div>
          ))
        ) : (
          <div className={styles.emptyShelf}>This shelf is waiting for a book.</div>
        )}
        {hasMoreBooks && !FullVisible && (
          <SeeAllButton shelfId={bookshelf.id} />
        )}
      </div>

      <div className={styles.woodShelf}>
        <span />
        <span />
      </div>
    </section>
  );
}
