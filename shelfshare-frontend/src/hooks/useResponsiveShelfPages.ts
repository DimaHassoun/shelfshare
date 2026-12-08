import { useCallback, useLayoutEffect, useState, type RefCallback, type SetStateAction } from "react";
import type { Book } from "../types/book.ts";
import { measureShelfFit } from "../utils/measureShelfFit.ts";

const ROWS_PER_PAGE = 4;

/**
 * Splits filtered books into responsive rows and paginates those rows.
 * The first ShelfRow provides its grid and card elements for measuring row capacity.
 */
export default function useResponsiveShelfPages(
  filteredBooks: Book[],
  resetKey: string,
) {
  const [gridElement, setGridElement] = useState<HTMLDivElement | null>(null);
  const [firstCardElement, setFirstCardElement] = useState<HTMLDivElement | null>(null);
  const [pagination, setPagination] = useState(() => ({
    page: 1,
    resetKey,
  }));
  const [booksPerRow, setBooksPerRow] = useState(1);

  const gridRef: RefCallback<HTMLDivElement> = useCallback((element) => {
    setGridElement(element);
  }, []);
  const firstCardRef: RefCallback<HTMLDivElement> = useCallback((element) => {
    setFirstCardElement(element);
  }, []);

  useLayoutEffect(() => {
    if (!gridElement || !firstCardElement) return;

    const updateBooksPerRow = () => {
      const measuredCount = measureShelfFit(gridElement, firstCardElement, null, filteredBooks.length);
      const fitCount = Number.isFinite(measuredCount) && measuredCount > 0 ? measuredCount : 1;
      setBooksPerRow((currentCount) => currentCount === fitCount ? currentCount : fitCount);
    };

    updateBooksPerRow();
    const observer = new ResizeObserver(updateBooksPerRow);
    observer.observe(gridElement);
    observer.observe(firstCardElement);

    return () => observer.disconnect();
  }, [filteredBooks.length, gridElement, firstCardElement]);

  // Group books into rows, then show at most ROWS_PER_PAGE rows on the current page.
  const safeBooksPerRow = Number.isFinite(booksPerRow) && booksPerRow >= 1
    ? Math.floor(booksPerRow)
    : 1;
  const bookRows = Array.from(
    { length: Math.ceil(filteredBooks.length / safeBooksPerRow) },
    (_, i) => filteredBooks.slice(i * safeBooksPerRow, (i + 1) * safeBooksPerRow),
  );
  const pageCount = Math.max(1, Math.ceil(bookRows.length / ROWS_PER_PAGE));
  const filtersChanged = pagination.resetKey !== resetKey;
  const currentPage = Math.min(filtersChanged ? 1 : pagination.page, pageCount);

  // Reset pagination immediately when filters change, avoiding a stale page for one render.
  if (filtersChanged || currentPage !== pagination.page) {
    setPagination({ page: currentPage, resetKey });
  }

  const visibleBookRows = bookRows.slice((currentPage - 1) * ROWS_PER_PAGE, currentPage * ROWS_PER_PAGE);
  const firstVisibleRowIndex = (currentPage - 1) * ROWS_PER_PAGE;
  const setPage = (nextPage: SetStateAction<number>) => {
    setPagination((current) => ({
      ...current,
      page: typeof nextPage === "function" ? nextPage(current.page) : nextPage,
    }));
  };

  return { gridRef, firstCardRef, page: currentPage, setPage, pageCount, visibleBookRows, firstVisibleRowIndex };
}