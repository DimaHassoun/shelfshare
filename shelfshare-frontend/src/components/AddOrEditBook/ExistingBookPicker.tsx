//imports
//types
import type { Book } from "../../types/book.ts";
import type { ShelfIdBrand } from "../../types/brand.ts";
import type { ShelfSummary } from "../../types/shelfSummary.ts";
//styles
import styles from "./AddOrEditBook.module.css";

/** Existing books, target shelf, selection state, and actions for the picker. */
type Props = {
  books: Book[];
  shelves: ShelfSummary[];
  shelfId?: ShelfIdBrand;
  selectedBookIds: Book["id"][];
  error: string;
  isLoading: boolean;
  isSaving: boolean;
  onShelfChange: (shelfId?: ShelfIdBrand) => void;
  onToggleBook: (bookId: Book["id"]) => void;
  onSave: () => void;
  onBack: () => void;
  searchText: string;
  page: number;
  totalPages: number;
  onSearchChange: (value: string) => void;
  onPreviousPage: () => void;
  onNextPage: () => void;
};

/** Lets the user select existing books and the shelf to add them to. */
export default function ExistingBookPicker({
  books,
  shelves,
  shelfId,
  selectedBookIds,
  error,
  isLoading,
  isSaving,
  onShelfChange,
  onToggleBook,
  onSave,
  onBack,
  searchText,
  page,
  totalPages,
  onSearchChange,
  onPreviousPage,
  onNextPage,
}: Props) {
  return (
    <section className={styles.form}>
      <div className={styles.heading}>
        <div><p className={styles.eyebrow}>Your books</p><h2 data-view-heading tabIndex={-1}>Choose a book</h2></div>
      </div>
      <label>
        Which shelf?
        <select
          value={shelfId ?? ""}
          disabled={isSaving}
          onChange={(event) => onShelfChange(event.target.value ? event.target.value as ShelfIdBrand : undefined)}
        >
          <option value="" disabled>Select a shelf</option>
          {shelves.map((shelf) => <option key={shelf.id} value={shelf.id}>{shelf.name}</option>)}
        </select>
      </label>
      {error && <p className={styles.formError} role="alert">{error}</p>}

      <div className={styles.existingBookSection}>
        <span className={styles.existingBookLabel}>Select books</span>
        <input
          type="search"
          className={styles.existingBookSearch}
          value={searchText}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search owned books"
          aria-label="Search owned books"
          disabled={isSaving}
        />
        <p className="sr-only" role="status">{isLoading ? "Loading your books…" : `${books.length} books listed`}</p>
        <div className={styles.existingBookList}>
          {isLoading && <p>Loading your books…</p>}
          {!isLoading && books.length === 0 && <p>No matching books found.</p>}
          {books.map((book) => (
            <label key={book.id} className={styles.existingBookOption}>
              <input
                type="checkbox"
                checked={selectedBookIds.includes(book.id)}
                disabled={isSaving}
                onChange={() => onToggleBook(book.id)}
              />
              <span><bdi>{book.title}</bdi><small  dir="auto">{book.author}</small></span>
            </label>
          ))}
        </div>
        {totalPages > 1 && (
          <div className={styles.existingBookPager}>
            <button type="button" onClick={onPreviousPage} disabled={page === 0 || isSaving}>Previous</button>
            <span>Page {page + 1} of {totalPages}</span>
            <button type="button" onClick={onNextPage} disabled={page >= totalPages - 1 || isSaving}>Next</button>
          </div>
        )}
      </div>
      <div className={styles.actions}>
        <button type="button" className={styles.cancelButton} onClick={onBack} disabled={isSaving}>Back</button>
        <button
          type="button"
          className={styles.saveButton}
          onClick={onSave}
          disabled={!selectedBookIds.length || !shelfId || isSaving}
          aria-busy={isSaving}
        >
          {isSaving ? "Adding…" : "Add books"}
        </button>
      </div>
    </section>
  );
}