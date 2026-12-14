import type { Book } from "../../types/book.ts";

export type BookFilters = {
  searchTerm: string;
  sortBy: "dateAdded" | "title" | "author";
  isDescending: boolean;
  statusFilter: "all" | Book["status"];
  genreFilter: string;
  isRefineOpen: boolean;
};