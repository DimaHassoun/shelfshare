import { useCallback, useLayoutEffect, useState, type RefCallback } from "react";
import type { Book } from "../types/book.ts";
import { measureShelfFit } from "../utils/measureShelfFit.ts";

/**
 * Splits the current server page into responsive visual rows.
 * The first ShelfRow provides its grid and card elements for measuring row capacity.
 */
export default function useResponsiveShelfPages(
  filteredBooks: Book[],
) {
  const [gridElement, setGridElement] = useState<HTMLDivElement | null>(null);
  const [firstCardElement, setFirstCardElement] = useState<HTMLDivElement | null>(null);
  const [booksPerRow, setBooksPerRow] = useState(2);

  const gridRef: RefCallback<HTMLDivElement> = useCallback((element) => {
    setGridElement(element);
  }, []);
  const firstCardRef: RefCallback<HTMLDivElement> = useCallback((element) => {
    setFirstCardElement(element);
  }, []);

  useLayoutEffect(() => {
    if (!gridElement || !firstCardElement) return;

    const updateBooksPerRow = () => {
      const measuredCount = measureShelfFit(gridElement, firstCardElement); // drop null and filteredBooks.length
      const fitCount = Number.isFinite(measuredCount) && measuredCount > 0 ? measuredCount : 1;
      setBooksPerRow((currentCount) => currentCount === fitCount ? currentCount : fitCount);
    };

    updateBooksPerRow();
    const observer = new ResizeObserver(updateBooksPerRow);
    observer.observe(gridElement);
    observer.observe(firstCardElement);

    return () => observer.disconnect();
  }, [filteredBooks.length, gridElement, firstCardElement]);

  // Group the current server page into responsive rows.
  const safeBooksPerRow = Number.isFinite(booksPerRow) && booksPerRow >= 1
    ? Math.floor(booksPerRow)
    : 1;
  const bookRows = Array.from(
    { length: Math.ceil(filteredBooks.length / safeBooksPerRow) },
    (_, i) => filteredBooks.slice(i * safeBooksPerRow, (i + 1) * safeBooksPerRow),
  );
  return { gridRef, firstCardRef, visibleBookRows: bookRows, booksPerRow: safeBooksPerRow };
}