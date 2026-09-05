import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Book } from "../../types/book.ts";
import { genreOptions } from "../../types/genres.ts";
import type { Shelf } from "../../types/shelf.ts";
import type { ShelfIdBrand, UserIdBrand } from "../../types/brand.ts";
import styles from "./AddOrEditBook.module.css";
import UpdateUploadImage from "../UpdateOrUploadImage/UpdateUploadImage.tsx";

const DEFAULT_BOOK_IMAGE = "/default-book.svg";

type Props = {
  book?: Book;
  ownerId: UserIdBrand;
  shelves?: Shelf[];
  ownedBooks?: Book[];
  defaultShelfId?: ShelfIdBrand;
  onSave: (book: Book, shelfId?: ShelfIdBrand) => void;
  onCancel: () => void;
};

export default function AddOrEditBook({ book, ownerId, shelves = [], ownedBooks = [], defaultShelfId, onSave, onCancel }: Props) {
  const [creationMode, setCreationMode] = useState<"choice" | "existing" | "new">(book ? "new" : "choice");
  const [draft, setDraft] = useState<Book>(book ? {
    ...book,
    photo: book.photo || DEFAULT_BOOK_IMAGE,
  } : {
    id: "new-book" as Book["id"],
    ownerId: ownerId!,
    title: "",
    author: "",
    genre: [],
    description: "",
    condition: "Very good",
    status: "sale",
    price: "$0",
    createdAt: "Just now",
    photo: DEFAULT_BOOK_IMAGE,
  });
  const [isImageEditorOpen, setIsImageEditorOpen] = useState(false);
  const [shelfId, setShelfId] = useState<ShelfIdBrand | undefined>(defaultShelfId ?? shelves[0]?.id);
  const [isGenreOpen, setIsGenreOpen] = useState(false);
  const genreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isGenreOpen) return;
    function handleClickOutside(event: MouseEvent) {
      if (genreRef.current && !genreRef.current.contains(event.target as Node)) {
        setIsGenreOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isGenreOpen]);

  function updateField(field: "title" | "author" | "genre" | "description" | "condition", value: string | string[]) {
    setDraft((currentBook) => ({ ...currentBook, [field]: value }));
  }

  function toggleGenre(genre: string) {
    setDraft((currentBook) => ({
      ...currentBook,
      genre: currentBook.genre.includes(genre)
        ? currentBook.genre.filter((g) => g !== genre)
        : [...currentBook.genre, genre],
    }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (draft.genre.length === 0) {
      setIsGenreOpen(true);
      return;
    }
    onSave(draft, shelfId);
  }

  function saveBookImage(image: string) {
    setDraft((currentBook) => ({ ...currentBook, photo: image }));
    setIsImageEditorOpen(false);
  }

  function setStatus(status: Book["status"]) {
    setDraft((currentBook) => status === "sale"
      ? { ...currentBook, status, price: currentBook.status === "sale" ? currentBook.price : "$0" }
      : { ...currentBook, status });
  }

  if (creationMode === "choice") {
    return (
      <section className={styles.form}>
        <div className={styles.heading}><div><p className={styles.eyebrow}>Add to your library</p><h2>What would you like to add?</h2></div></div>
        <button type="button" className={styles.saveButton} onClick={() => setCreationMode("existing")} disabled={!ownedBooks.length}>Add an existing book</button>
        <button type="button" className={styles.changeImageButton} onClick={() => setCreationMode("new")}>Add a new book</button>
        {!ownedBooks.length && <p>You do not own any other books yet.</p>}
        <button type="button" className={styles.cancelButton} onClick={onCancel}>Cancel</button>
      </section>
    );
  }

  if (creationMode === "existing") {
    return (
      <section className={styles.form}>
        <div className={styles.heading}><div><p className={styles.eyebrow}>Your books</p><h2>Choose a book</h2></div></div>
        <label>Which shelf?
          
          <select value={shelfId} onChange={(event) => setShelfId(event.target.value as ShelfIdBrand)} required>
          {shelves.map((shelfOption) => <option key={shelfOption.id} value={shelfOption.id}>{shelfOption.name}</option>)}
        </select></label>
        
        <div className={styles.existingBookList}>
          {ownedBooks.map((ownedBook) => <button type="button" key={ownedBook.id} className={styles.existingBookOption} onClick={() => onSave(ownedBook, shelfId)}>{ownedBook.title}<small>{ownedBook.author}</small></button>)}
        </div>
        <button type="button" className={styles.cancelButton} onClick={() => setCreationMode("choice")}>Back</button>
      </section>
    );
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <div className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>Your shelf, your story</p>
          <h2>{book ? "Edit book" : "Add a physical book"}</h2>
        </div>
        <button type="button" className={styles.closeButton} onClick={onCancel} aria-label="Close edit form">X</button>
      </div>
      <label>Title<input placeholder="The book's title" value={draft.title} onChange={(event) => updateField("title", event.target.value)} required /></label>
      <label>Author<input placeholder="Who wrote it?" value={draft.author} onChange={(event) => updateField("author", event.target.value)} required /></label>

      <div className={styles.twoFields}>
        <label>Genre
          <div className={styles.genreSelect} ref={genreRef}>
            <button
              type="button"
              className={styles.genreSelectTrigger}
              onClick={() => setIsGenreOpen((open) => !open)}
              aria-haspopup="listbox"
              aria-expanded={isGenreOpen}
            >
              <span className={draft.genre.length ? undefined : styles.genrePlaceholder}>
                {draft.genre.length ? draft.genre.join(", ") : "Select a genre"}
              </span>
              <span className={styles.genreCaret} aria-hidden="true">▾</span>
            </button>
            {isGenreOpen && (
              <ul className={styles.genreOptions} role="listbox" aria-multiselectable="true">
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
        </label>
        
        <label>Condition<select value={draft.condition} onChange={(event) => updateField("condition", event.target.value)}>
          <option>Like new</option><option>Very good</option><option>Good</option><option>Well loved</option>
        </select></label>
      </div>

      {!book && <label>Which shelf?<select value={shelfId} onChange={(event) => setShelfId(event.target.value as ShelfIdBrand)} required>
        {shelves.map((shelfOption) => <option key={shelfOption.id} value={shelfOption.id}>{shelfOption.name}</option>)}
      </select></label>}
      <div className={styles.statusChooser}>
        <span>Offering</span>
        <div className={styles.statusButtons}>
          <button type="button" className={draft.status === "sale" ? styles.selected : ""} onClick={() => setStatus("sale")}>For sale</button>
          <button type="button" className={draft.status === "free" ? styles.selected : ""} onClick={() => setStatus("free")}>Free / giveaway</button>
        </div>
        {draft.status === "sale" && <label className={styles.priceField}>Price<input value={draft.price} onChange={(event) => setDraft((currentBook) => currentBook.status === "sale" ? { ...currentBook, price: event.target.value } : currentBook)} placeholder="$0" required /></label>}
      </div>
      <label>A little note<textarea placeholder="What should its next reader know?" value={draft.description} onChange={(event) => updateField("description", event.target.value)} rows={3} /></label>
      <div className={styles.imageSection}>
        <img src={draft.photo || DEFAULT_BOOK_IMAGE} alt="Book preview" className={styles.imagePreview} />
        <div>
          <button type="button" className={styles.changeImageButton} onClick={() => setIsImageEditorOpen(true)}>Change photo</button>
          {draft.photo !== DEFAULT_BOOK_IMAGE && <button type="button" className={styles.changeImageButton} onClick={() => setDraft((currentBook) => ({ ...currentBook, photo: DEFAULT_BOOK_IMAGE }))}>Remove photo</button>}
        </div>
      </div>
      
      <div className={styles.actions}>
        <button type="button" className={styles.cancelButton} onClick={onCancel}>Cancel</button>
        <button type="submit" className={styles.saveButton}>{book ? "Save changes" : "Put on shelf"}</button>
      </div>
      {isImageEditorOpen && <UpdateUploadImage imageType="book" onSave={saveBookImage} onCancel={() => setIsImageEditorOpen(false)} />}
    </form>
  );
}
