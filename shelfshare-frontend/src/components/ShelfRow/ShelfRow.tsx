/**Shelf*/

//imports
// React hooks
import { useCallback, useLayoutEffect, useRef, useState, type RefCallback } from "react";
import { useSelector } from "react-redux";
//types
import type { Shelf } from "../../types/shelf.ts";
import type { Book } from "../../types/book";
import type { RootState } from "../../Store/store.ts";
//styles
import styles from "./ShelfRow.module.css";
//other components
import BookCard from "../BookCard/BookCard.tsx";
import SeeAllButton from "../SeeAllButton/SeeAllButten.tsx";
//redux store
import { selectUserById } from "../../Store/sliceUsers.ts";
import { useCurrentUserId } from "../../Store/hooks.ts";
import { measureShelfFit } from "../../utils/measureShelfFit.ts";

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
  /** Determines whether to display all books or use preview mode. */
  FullVisible?: boolean;
  gridRef?: RefCallback<HTMLDivElement>;
  firstCardRef?: RefCallback<HTMLDivElement>;
};

export default function ShelfRow({ books, bookshelf, FullVisible, gridRef: externalGridRef, firstCardRef }: Props) {
  const currentUserId = useCurrentUserId();
  // Reference to the grid container.
  // Used to measure its available width and observe size changes.
  const gridRef = useRef<HTMLDivElement>(null);
  const firstSlotRef = useRef<HTMLDivElement>(null);
  const seeAllRef = useRef<HTMLButtonElement>(null);
  const setGridRef = useCallback((element: HTMLDivElement | null) => {
    gridRef.current = element;
    externalGridRef?.(element);
  }, [externalGridRef]);
  const setFirstSlotRef = useCallback((element: HTMLDivElement | null) => {
    firstSlotRef.current = element;
    firstCardRef?.(element);
  }, [firstCardRef]);

  // Tracks the maximum number of books that can fit inside the grid.
  const [visibleBookCount, setVisibleBookCount] = useState(books.length);

  // Determines whether there are additional books that are not displayed.
  const hasMoreBooks = visibleBookCount < books.length;
  /* Retrieves the shelf owner's username from the Redux store.
  to display the owner's name in preview mode.*/
  const username = useSelector((state: RootState) =>
    selectUserById(state, bookshelf.ownerId)?.username,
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
  useLayoutEffect(() => {
    if (FullVisible) return;

    const grid = gridRef.current;
    const firstCard = firstSlotRef.current;
    if (!grid || !firstCard) return;

    const updateVisibleBookCount = () => {
      const fitCount = measureShelfFit(grid, firstCard, seeAllRef.current, books.length);
      setVisibleBookCount((currentCount) => currentCount === fitCount ? currentCount : fitCount);
    };

    // Performs the initial calculation and observes subsequent size changes.
    updateVisibleBookCount();
    const observer = new ResizeObserver(updateVisibleBookCount);
    observer.observe(grid);
    observer.observe(firstCard);
    if (seeAllRef.current) observer.observe(seeAllRef.current);

    // Disconnects the observer when the effect is cleaned up.
    return () => observer.disconnect();
  }, [books.length, FullVisible, hasMoreBooks]);

  // Full mode displays every book; preview mode displays only the books that fit.
  const visibleBooks = FullVisible ? books : books.slice(0, visibleBookCount);

  return (
    <section className={styles.section}>
      {/*Display Username */}
      {!FullVisible && (
        <div className={styles.heading}>
          <div>
            <h2 className={styles.title}>{bookshelf.name}</h2>
            <h2 className={styles.titleuser}>{currentUserId === bookshelf.ownerId ? "Me" : username}</h2>
          </div>
        </div>
      )}
      {/* Displays the books that fit inside the grid */}
      <div
        className={styles.grid}
        ref={setGridRef}
      >
        {books.length ? (
          visibleBooks.map((book, index) => (
            <div
              className={styles.slot}
              key={book.id}
              ref={index === 0 ? setFirstSlotRef : undefined}
            >
              <BookCard book={book} shelfId={bookshelf.id} />
            </div>
          ))
        ) : (
          <div className={styles.emptyShelf}>This shelf is waiting for a book.</div>
        )}
        {hasMoreBooks && !FullVisible && (
          <SeeAllButton shelfId={bookshelf.id} buttonRef={seeAllRef} />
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
