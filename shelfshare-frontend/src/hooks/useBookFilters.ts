
import { useMemo, useState } from "react";
import type { Book } from "../types/book.ts";

type SortOption = "dateAdded" | "title" | "author";

export type BookFilters = {
  searchTerm: string;
  sortBy: SortOption;
  isDescending: boolean;
  statusFilter: "all" | Book["status"];
  genreFilter: string;
  isRefineOpen: boolean;
};

const sortComparators: Record<SortOption, (book: Book) => string> = {
  dateAdded: (book) => book.createdAt,
  title: (book) => book.title,
  author: (book) => book.author,
};

/**
 * Manages book search, status and genre filters, and sorting.
 * Returns the control state and the resulting list for the supplied books.
 */
export default function useBookFilters(books: Book[]) {
  const [filters, setFilter] = useState<BookFilters>({
    searchTerm: "",
    sortBy: "dateAdded",
    isDescending: true,
    statusFilter: "all",
    genreFilter: "all",
    isRefineOpen: false,
  });
  const { searchTerm, sortBy, isDescending, statusFilter, genreFilter } = filters;

  // Recompute the displayed books only when the input books or filter controls change.
  const filteredBooks = useMemo(() => {
    return books
      .filter((book) => {
        const searchableText = `${book.title} ${book.author}`.toLowerCase();
        return searchableText.includes(searchTerm.toLowerCase().trim())
          && (statusFilter === "all" || book.status === statusFilter)
          && (genreFilter === "all" || book.genre.includes(genreFilter));
      })
      .sort((a, b) => {
        const av = sortComparators[sortBy](a);
        const bv = sortComparators[sortBy](b);
        return av.localeCompare(bv) * (isDescending ? -1 : 1);
      });
  }, [books, searchTerm, sortBy, isDescending, statusFilter, genreFilter]);

  /** Clear the availability and genre filters without resetting search or sort. */
  const clearFilters = () => {
    setFilter((current) => ({ ...current, statusFilter: "all", genreFilter: "all" }));
  };

  return {
    filters, setFilter,
    filteredBooks, clearFilters,
  };
}