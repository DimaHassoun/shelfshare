
import { useMemo, useState } from "react";
import type { Book } from "../types/book.ts";

type SortOption = "dateAdded" | "title" | "author";

export default function useBookFilters(books: Book[]) {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("dateAdded");
  const [isDescending, setIsDescending] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"all" | Book["status"]>("all");
  const [genreFilter, setGenreFilter] = useState("all");
  const [isRefineOpen, setIsRefineOpen] = useState(false);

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