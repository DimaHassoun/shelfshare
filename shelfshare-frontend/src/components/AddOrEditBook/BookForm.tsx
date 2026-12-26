//imports
//react
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
//types
import type { Book, NewBook } from "../../types/book.ts";
import { genreOptions } from "../../types/genres.ts";
import type { ShelfIdBrand } from "../../types/brand.ts";
import type { Shelf } from "../../types/shelf.ts";
import { DEFAULT_BOOK_IMAGE } from "../../constants/images.ts";
import useClickOutside from "../../hooks/useClickOutside.ts";
//other component
import UpdateUploadImage from "../UpdateOrUploadImage/UpdateUploadImage.tsx";
//styles
import styles from "./AddOrEditBook.module.css";

/** Book draft data and callbacks for the editable book fields. */
type Props = {
  book?: Book;
  draft: NewBook;
  error: string;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
  onFieldChange: (field: "title" | "author" | "genre" | "description" | "condition", value: string | string[]) => void;
  onGenreToggle: (genre: string) => void;
  onStatusChange: (status: Book["status"]) => void;
  onPriceChange: (price: string) => void;
  onPhotoChange: (photo: string) => void;
  onErrorClear: () => void;
  isSubmitting?: boolean;
} & (
    | {
      actionType: "add";
      shelves: Shelf[];
      shelfId?: ShelfIdBrand;
      onShelfChange: (shelfId?: ShelfIdBrand) => void;
    }
    | {
      actionType: "edit";
      shelves?: never;
      shelfId?: never;
      onShelfChange?: never;
    }
  );

const ERROR_FIELDS = ["title", "author", "description", "genre", "price", "shelf"] as const;
type ErrorField = (typeof ERROR_FIELDS)[number];

/** Renders the book details form and reports edits through callbacks supplied by its parent. */
export default function BookForm({
  actionType,
  book,
  draft,
  shelves,
  shelfId,
  error,
  onSubmit,
  onCancel,
  onShelfChange,
  onFieldChange,
  onGenreToggle,
  onStatusChange,
  onPriceChange,
  onPhotoChange,
  onErrorClear,
  isSubmitting,
}: Props) {
  const genreId = useId();
  const [isGenreOpen, setIsGenreOpen] = useState(false);
  const [isImageEditorOpen, setIsImageEditorOpen] = useState(false);
  const genreRef = useClickOutside<HTMLDivElement>(isGenreOpen, () => setIsGenreOpen(false));
  const formRef = useRef<HTMLFormElement>(null);
  const errorId = `${genreId}-error`;
  // Every form message names its field, for example "Title is required."
  const errorField = ERROR_FIELDS.find((field) => error.toLowerCase().includes(field));
  const linkError = (field: ErrorField) =>
    errorField === field ? { "aria-invalid": true, "aria-describedby": errorId } : {};

  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"]')?.focus();
  }, [error]);

  /** Clears a previous genre validation error when the user selects a genre. */
  function toggleGenre(genre: string) {
    const isAddingGenre = !draft.genre.includes(genre);
    onGenreToggle(genre);
    if (isAddingGenre) onErrorClear();
  }
  /** Keeps the NIS symbol in the price field and replaces any dollar signs. */
  function withNisSymbol(price: string | undefined) {
    const amount = (price ?? "").replace(/^[₪$]\s*/, "").replace(/[₪$]/g, "");
    return `₪${amount}`;
  }

  return (
    <form className={styles.form} ref={formRef} onSubmit={onSubmit}>
      <div className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>Your shelf, your story</p>
          <h2 data-view-heading tabIndex={-1}>{book && actionType === "edit" ? "Edit book" : "Add a physical book"}</h2>
        </div>
        <button type="button" className={styles.closeButton} onClick={onCancel} aria-label="Close edit form">X</button>
      </div>
      <label>Title<input dir="auto" placeholder="The book's title" value={draft.title} maxLength={150} {...linkError("title")} onChange={(event) => onFieldChange("title", event.target.value)} required /></label>
      <label>Author<input dir="auto" placeholder="Who wrote it?" value={draft.author} maxLength={100} {...linkError("author")} onChange={(event) => onFieldChange("author", event.target.value)} required /></label>

      <div className={styles.twoFields}>
        <div className={styles.field}>
          <span id={`${genreId}-label`}>Genre</span>
          <div className={styles.genreSelect} ref={genreRef}
            onKeyDown={(event) => {
              if (event.key !== "Escape" || !isGenreOpen) return;
              // Close only the list, not the whole dialog.
              event.preventDefault();
              event.stopPropagation();
              setIsGenreOpen(false);
              event.currentTarget.querySelector("button")?.focus();
            }}>
            <button type="button" className={styles.genreSelectTrigger}
              data-invalid={errorField === "genre" || undefined}
              aria-describedby={errorField === "genre" ? errorId : undefined}
              onClick={() => setIsGenreOpen((open) => !open)}
              aria-expanded={isGenreOpen} aria-labelledby={`${genreId}-label ${genreId}-value`}>
              <span id={`${genreId}-value`} className={draft.genre.length ? undefined : styles.genrePlaceholder}>
                {draft.genre.length ? draft.genre.join(", ") : "Select a genre"}
              </span>
              <span className={styles.genreCaret} aria-hidden="true">▾</span>
            </button>
            {isGenreOpen && (
              <ul className={styles.genreOptions} aria-labelledby={`${genreId}-label`}>
                {genreOptions.map((genre) => (
                  <li key={genre}>
                    <label className={styles.genreOption}>
                      <input type="checkbox" checked={draft.genre.includes(genre)} onChange={() => toggleGenre(genre)} />
                      {genre}
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <label>Condition<select value={draft.condition} onChange={(event) => onFieldChange("condition", event.target.value)}>
          <option>Like new</option><option>Very good</option><option>Good</option><option>Well loved</option>
        </select></label>
      </div>

      {actionType === "add" && (
        <label>Which shelf?<select value={shelfId ?? ""} {...linkError("shelf")} onChange={(event) => onShelfChange(event.target.value ? event.target.value as ShelfIdBrand : undefined)}>
          <option value="" disabled>Select a shelf</option>
          {shelves.map((shelf) => <option key={shelf.id} value={shelf.id}>{shelf.name}</option>)}
        </select></label>
      )}

      <div className={styles.statusChooser}>
        <span>Offering</span>
        <div className={styles.statusButtons}>
          <button aria-pressed={draft.status === "sale"} type="button" className={draft.status === "sale" ? styles.selected : ""} onClick={() => onStatusChange("sale")}>For sale</button>
          <button aria-pressed={draft.status === "free"} type="button" className={draft.status === "free" ? styles.selected : ""} onClick={() => onStatusChange("free")}>Free / giveaway</button>
          <button aria-pressed={draft.status === "display"} type="button" className={draft.status === "display" ? styles.selected : ""} onClick={() => onStatusChange("display")}>Display only</button>
        </div>
        {draft.status === "sale" && <label className={styles.priceField}>Price<input value={withNisSymbol(draft.price)} {...linkError("price")} onChange={(event) => onPriceChange(withNisSymbol(event.target.value))} placeholder="₪0" required /></label>}
      </div>

      <label>A little note<textarea dir="auto" placeholder="What should its next reader know?" value={draft.description} maxLength={1000} {...linkError("description")} onChange={(event) => { onFieldChange("description", event.target.value); if (event.target.value.trim()) onErrorClear(); }} rows={3} required /></label>

      <div className={styles.imageSection}>
        <img src={draft.photo || DEFAULT_BOOK_IMAGE} alt={draft.photo && draft.photo !== DEFAULT_BOOK_IMAGE ? "Book preview" : ""} className={styles.imagePreview} />
        <div>
          <button type="button" className={styles.changeImageButton} onClick={() => setIsImageEditorOpen(true)}>Change photo</button>
          {draft.photo !== DEFAULT_BOOK_IMAGE && <button type="button" className={styles.changeImageButton} onClick={() => onPhotoChange(DEFAULT_BOOK_IMAGE)}>Remove photo</button>}
        </div>
      </div>

      {error && <p id={errorId} className={styles.formError} role="alert">{error}</p>}
      <div className={styles.actions}>
        <button type="button" className={styles.cancelButton} onClick={onCancel}>Cancel</button>
        <button type="submit" className={styles.saveButton} disabled={isSubmitting} aria-busy={isSubmitting}>
          {isSubmitting ? "Saving…" : book && actionType === "edit" ? "Save changes" : "Put on shelf"}
        </button>
      </div>
      {isImageEditorOpen && <UpdateUploadImage imageType="book" onSave={(image) => { onPhotoChange(image); setIsImageEditorOpen(false); }} onCancel={() => setIsImageEditorOpen(false)} />}
    </form>
  );
}
