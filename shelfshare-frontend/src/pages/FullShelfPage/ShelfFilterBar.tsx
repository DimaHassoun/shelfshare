import { ArrowUpDown, ChevronDown, Search, SlidersHorizontal } from "lucide-react";
import type { Dispatch, SetStateAction } from "react";
import { genreOptions } from "../../types/genres.ts";
import type { BookFilters } from "./bookFilters.ts";
import styles from "./FullShelfPage.module.css";

type Props = {
  filters: BookFilters;
  setFilter: Dispatch<SetStateAction<BookFilters>>;
  clearFilters: () => void;
  onSearchChange: (value: string) => void;
  onRefineToggle: () => void;
};

/** Search, sort, and refine controls for the current shelf's books. */
export default function ShelfFilterBar({ filters, setFilter, clearFilters, onSearchChange, onRefineToggle }: Props) {
  return (
    <>
      <div className={styles.filterBar}>
        <div className={styles.searchField}>
          <Search size={14} aria-hidden="true" />
          <input
            dir="auto"
            type="search"
            value={filters.searchTerm}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search by title or author..."
            aria-label="Search by title or author"
          />
        </div>
        <div className={styles.selectField}>
          <select
            value={filters.sortBy}
            onChange={(event) => {
              const sortBy = event.target.value as BookFilters["sortBy"];
              setFilter((current) => ({ ...current, sortBy, isDescending: sortBy === "dateAdded" }));
            }}
            aria-label="Sort books"
          >
            <option value="dateAdded">Date Added</option>
            <option value="title">Title A-Z</option>
            <option value="author">Author A-Z</option>
          </select>
          <ChevronDown size={12} aria-hidden="true" />
        </div>
        <button
          type="button"
          className={styles.iconButton}
          onClick={() => setFilter((current) => ({ ...current, isDescending: !current.isDescending }))}
          title={filters.isDescending ? "Descending order" : "Ascending order"}
          aria-label={filters.isDescending ? "Descending order" : "Ascending order"}
        >
          <ArrowUpDown size={14} className={filters.isDescending ? styles.descending : ""} />
        </button>
        <button
          type="button"
          className={styles.refineButton}
          onClick={onRefineToggle}
          aria-expanded={filters.isRefineOpen}
        >
          <SlidersHorizontal size={14} /> Refine
        </button>
      </div>

      {filters.isRefineOpen && (
        <div className={styles.refinePanel}>
          <label>
            Availability
            <select
              value={filters.statusFilter}
              onChange={(event) => setFilter((current) => ({
                ...current,
                statusFilter: event.target.value as BookFilters["statusFilter"],
              }))}
            >
              <option value="all">All books</option>
              <option value="free">Free</option>
              <option value="sale">For sale</option>
              <option value="display">Display only</option>
            </select>
          </label>
          <label>
            Genre
            <select
              value={filters.genreFilter}
              onChange={(event) => setFilter((current) => ({ ...current, genreFilter: event.target.value }))}
            >
              <option value="all">All genres</option>
              {genreOptions.map((genre) => <option key={genre} value={genre}>{genre}</option>)}
            </select>
          </label>
          <button type="button" className={styles.clearFiltersButton} onClick={clearFilters}>
            Clear filters
          </button>
        </div>
      )}
    </>
  );
}
