/**Shelf*/

//imports
// React hooks
import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
//types
import type { Shelf } from "../../types/shelf.ts";
import type { Book } from "../../types/book";
import type { UserIdBrand } from "../../types/brand.ts";
//styles
import styles from "./ShelfRow.module.css";
//other components
import BookCard from "../BookCard/BookCard.tsx";
import SeeAllButton from "../SeeAllButton/SeeAllButten.tsx";
//redux store
import { getUserInfoById } from "../../Store/sliceUsers.ts";

/**
 * ShelfRow Component
 *
 * Displays a bookshelf with its name, owner information and book cards.
 *
 * Supports two display modes:
 * - Preview mode: Displays only the books that fit in the available width
 *   and provides a See All button when additional books exist.
 * - Full mode: Displays all books without the See All button.
 */

// props type definition
type Props = {
  books: Book[];
  bookshelf: Shelf;
  UserId?: UserIdBrand;
  /** Determines whether to display all books or use preview mode. */
  FullVisible?: boolean;
};

export default function ShelfRow({ books, bookshelf, UserId, FullVisible }: Props) {
  // Reference to the grid container.
  // Used to measure its available width and observe size changes.
  const gridRef = useRef<HTMLDivElement>(null);

  // Tracks the maximum number of books that can fit inside the grid.
  const [visibleBookCount, setVisibleBookCount] = useState(books.length);

  // Determines whether there are additional books that are not displayed.
  const hasMoreBooks = visibleBookCount < books.length;
  /* Retrieves the shelf owner's username from the Redux store.
  to display the owner's name in preview mode.*/
  const username = useSelector((state: any) =>
    getUserInfoById(state.users, bookshelf.ownerId as UserIdBrand)?.username,
  );

  /**
   * Responsive Book Display
   *
   * Calculates how many book cards can fit inside the grid.
   *
   * In preview mode, ResizeObserver monitors the grid's dimensions
   * and recalculates the visible book count whenever its size changes.
   *
   * The calculation accounts for:
   * - Available grid width.
   * - Gap between book cards.
   * - Fixed book card width.
   * - Space reserved for the See All button.
   *
   * Skips the calculation in full mode because all books are displayed.
   * Disconnects the observer when the effect is cleaned up.
   */
  useEffect(() => {
    if (FullVisible) return;

    const grid = gridRef.current;
    if (!grid) return;

    const updateVisibleBookCount = () => {
      const styles = getComputedStyle(grid);
      // Retrieve the column gap
      const gap = parseFloat(styles.columnGap) || 0;
      const firstBookSlot = grid.querySelector<HTMLElement>("[data-book-slot]");
      const cardWidth = firstBookSlot?.getBoundingClientRect().width || 170;
      const actionWidth = Math.min(120, Math.max(76, grid.clientWidth * 0.3));
      const availableWidth = grid.clientWidth - grid.clientLeft;
      // Math.max ensures that at least one book can be displayed.
      const bookCount = Math.max(
        1,
        Math.floor((availableWidth + gap - actionWidth - gap) / (cardWidth + gap)),
      );
      setVisibleBookCount(Math.min(books.length, bookCount));
    };

    // Performs the initial calculation and observes subsequent size changes.
    updateVisibleBookCount();
    const observer = new ResizeObserver(updateVisibleBookCount);
    observer.observe(grid);

    // Disconnects the observer when the effect is cleaned up.
    return () => observer.disconnect();
  }, [books.length, FullVisible]);

  // Full mode displays every book; preview mode displays only the books that fit.
  const visibleBooks = FullVisible ? books : books.slice(0, visibleBookCount);

  return (
    <section className={styles.section}>
      {/*Display Username */}
      <div className={styles.heading}>
        <div>
          <h2 className={styles.title}>{bookshelf.name}</h2>
          {!FullVisible && (<h2 className={styles.titleuser}>{UserId === bookshelf.ownerId ? "Me" : username}</h2>)}
        </div>
      </div>
      {/* Displays the books that fit inside the grid */}
      <div className={styles.grid} ref={gridRef} data-shelf-grid>
        {books.length ? (
          visibleBooks.map((book) => (
            <div className={styles.slot} key={book.id} data-book-slot>
              <BookCard book={book} shelfId={bookshelf.id} />
            </div>
          ))
        ) : (
          <div className={styles.emptyShelf}>This shelf is waiting for a book.</div>
        )}
        {hasMoreBooks && !FullVisible && (
          <SeeAllButton shelfId={bookshelf.id} />
        )}
      </div>
      
      {/* Decorative wooden shelf */}
      <div className={styles.woodShelf}>
        <span />
        <span />
      </div>
    </section>
  );
}
