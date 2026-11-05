
import { useMemo, useState } from "react";
import type { Book } from "../types/book.ts";

type SortOption = "dateAdded" | "title" | "author";

/**
 * Manages book search, status and genre filters, and sorting.
 * Returns the control state and the resulting list for the supplied books.
 */
export default function useBookFilters(books: Book[]) {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("dateAdded");
  const [isDescending, setIsDescending] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"all" | Book["status"]>("all");
  const [genreFilter, setGenreFilter] = useState("all");
  const [isRefineOpen, setIsRefineOpen] = useState(false);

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
        const av = sortBy === "dateAdded" ? a.createdAt : a[sortBy];
        const bv = sortBy === "dateAdded" ? b.createdAt : b[sortBy];
        return av.localeCompare(bv) * (isDescending ? -1 : 1);
      });
  }, [books, searchTerm, sortBy, isDescending, statusFilter, genreFilter]);

  /** Clear the availability and genre filters without resetting search or sort. */
  const clearFilters = () => {
    setStatusFilter("all");
    setGenreFilter("all");
  };

  return {
    searchTerm, setSearchTerm,
    sortBy, setSortBy,
    isDescending, setIsDescending,
    statusFilter, setStatusFilter,
    genreFilter, setGenreFilter,
    isRefineOpen, setIsRefineOpen,
    filteredBooks, clearFilters,
  };
}