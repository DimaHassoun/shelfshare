//imports
//types
import type { Book } from "../../types/book.ts";
import type { ShelfIdBrand } from "../../types/brand.ts";
import type { Shelf } from "../../types/shelf.ts";
//styles
import styles from "./AddOrEditBook.module.css";

/** Existing books, target shelf, selection state, and actions for the picker. */
type Props = {
  books: Book[];
  shelves: Shelf[];
  shelfId?: ShelfIdBrand;
  selectedBookIds: Book["id"][];
  error: string;
  onShelfChange: (shelfId?: ShelfIdBrand) => void;
  onToggleBook: (bookId: Book["id"]) => void;
  onSave: () => void;
  onBack: () => void;
};

/** Lets the user select existing books and the shelf to add them to. */
export default function ExistingBookPicker({
  books,
  shelves,
  shelfId,
  selectedBookIds,
  error,
  onShelfChange,
  onToggleBook,
  onSave,
  onBack,
}: Props) {
  return (
    <section className={styles.form}>
      <div className={styles.heading}>
        <div><p className={styles.eyebrow}>Your books</p><h2>Choose a book</h2></div>
      </div>
      <label>
        Which shelf?
        <select value={shelfId ?? ""} onChange={(event) => onShelfChange(event.target.value ? event.target.value as ShelfIdBrand : undefined)}>
          <option value="" disabled>Select a shelf</option>
          {shelves.map((shelf) => <option key={shelf.id} value={shelf.id}>{shelf.name}</option>)}
        </select>
      </label>
      {error && <p className={styles.formError} role="alert">{error}</p>}

      <div className={styles.existingBookSection}>
        <span className={styles.existingBookLabel}>Select books</span>
        <div className={styles.existingBookList}>
          {books.map((book) => (
            <label key={book.id} className={styles.existingBookOption}>
              <input
                type="checkbox"
                checked={selectedBookIds.includes(book.id)}
                onChange={() => onToggleBook(book.id)}
              />
              <span>{book.title}<small>{book.author}</small></span>
            </label>
          ))}
        </div>
      </div>
      <div className={styles.actions}>
        <button type="button" className={styles.cancelButton} onClick={onBack}>Back</button>
        <button type="button" className={styles.saveButton} onClick={onSave} disabled={!selectedBookIds.length}>Add books</button>
      </div>
    </section>
  );
}
