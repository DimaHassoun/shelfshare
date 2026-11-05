import { useEffect, useRef, useState } from "react";
import type { Book } from "../types/book.ts";

const ROWS_PER_PAGE = 4;

/**
 * Splits filtered books into responsive rows and paginates those rows.
 * Attach `shelvesRef` to the shelf container so its width can determine how
 * many book cards fit in each row.
 */
export default function useResponsiveShelfPages(filteredBooks: Book[]) {
  const shelvesRef = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(1);
  const [booksPerRow, setBooksPerRow] = useState(1);

  // Start at the first page whenever the search or filters change the books.
  useEffect(() => {
    setPage(1);
  }, [filteredBooks]);

  useEffect(() => {
    const shelvesElement = shelvesRef.current;
    if (!shelvesElement) return;

    // Measure the available width and current card width to determine row capacity.
    const updateBooksPerRow = () => {
      const gap = Math.min(27, Math.max(12, window.innerWidth * 0.021));
      const firstShelfGrid = shelvesElement.querySelector<HTMLElement>("[data-shelf-grid]");
      const firstBookSlot = firstShelfGrid?.querySelector<HTMLElement>("[data-book-slot]");
      const cardWidth = firstBookSlot?.getBoundingClientRect().width || 170;
      const availableWidth = shelvesElement.clientWidth * 0.88;
      setBooksPerRow(Math.max(1, Math.floor((availableWidth + gap) / (cardWidth + gap))));
    };

    // Recalculate after resizing and restart pagination from the first page.
    const handleWindowResize = () => {
      updateBooksPerRow();
      setPage(1);
    };

    updateBooksPerRow();
    const observer = new ResizeObserver(updateBooksPerRow);
    observer.observe(shelvesElement);
    window.addEventListener("resize", handleWindowResize);

    return () => {
      // Remove observers and listeners when the shelf container unmounts.
      observer.disconnect();
      window.removeEventListener("resize", handleWindowResize);
    };
  }, []);

  // Group books into rows, then show at most ROWS_PER_PAGE rows on the current page.
  const bookRows = Array.from(
    { length: Math.ceil(filteredBooks.length / booksPerRow) },
    (_, i) => filteredBooks.slice(i * booksPerRow, (i + 1) * booksPerRow),
  );
  const pageCount = Math.max(1, Math.ceil(bookRows.length / ROWS_PER_PAGE));
  const visibleBookRows = bookRows.slice((page - 1) * ROWS_PER_PAGE, page * ROWS_PER_PAGE);

  return { shelvesRef, page, setPage, pageCount, visibleBookRows };
}