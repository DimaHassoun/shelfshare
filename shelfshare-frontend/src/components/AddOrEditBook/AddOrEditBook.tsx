//imports
import { useEffect, useRef, useState, type FormEvent } from "react";
//types
import type { Book } from "../../types/book.ts";
import { genreOptions } from "../../types/genres.ts";
import type { Shelf } from "../../types/shelf.ts";
import type { ShelfIdBrand, UserIdBrand } from "../../types/brand.ts";
//other components
import UpdateUploadImage from "../UpdateOrUploadImage/UpdateUploadImage.tsx";
import ConfirmationMessage from "../ConfirmationMessage/ConfirmationMessage.tsx";
//styles
import styles from "./AddOrEditBook.module.css";
//redux
import { useSelector } from 'react-redux';
import { selectShelvesByUserId } from "../../Store/sliceShelf.ts";
import { selectAllBooksByUserId } from "../../Store/sliceBook.ts";

/** before updating we need to call confirmation message */

// Constants
const DEFAULT_BOOK_IMAGE = "/default-book.svg";

type AddOrEditBookState = {
  shelfs: {
    mockShelves: Shelf[];
  };
  books: {
    mockBooks: Book[];
  };
};

// Props type definition
type Props = {
  actionType: "add" | "edit";
  book?: Book;
  BookShelfId?: ShelfIdBrand;
  ownerId: UserIdBrand;
  onSave: (book: Book, shelfId?: ShelfIdBrand) => void;
  onCancel: () => void;
};

export default function AddOrEditBook({ actionType, book, BookShelfId, ownerId, onSave, onCancel }: Props) {

  // Get the user's shelves from the Redux store
  const userShelves = useSelector((state: AddOrEditBookState) => selectShelvesByUserId(state, ownerId));
  // Get all books owned by the user from the Redux store
  const ownedBooks = useSelector((state: AddOrEditBookState) => selectAllBooksByUserId(state, ownerId));
  // State variables for managing the form and its fields
  const [creationMode, setCreationMode] = useState<"choice" | "existing" | "new">(book && actionType === "edit" ? "new" : "choice");

  // State for the draft book being edited or created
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
  const [shelfId, setShelfId] = useState<ShelfIdBrand>(BookShelfId || (userShelves.length > 0 ? userShelves[0].id : "new-shelf" as ShelfIdBrand));
  const [isGenreOpen, setIsGenreOpen] = useState(false);
  const [selectedExistingBookIds, setSelectedExistingBookIds] = useState<Book["id"][]>([]);
  const [isExistingBooksConfirmationOpen, setIsExistingBooksConfirmationOpen] = useState(false);
  const [isAddEditBookConfirmationOpen, setIsAddEditBookConfirmationOpen] = useState(false);

  const genreRef = useRef<HTMLDivElement>(null);

  // Close the genre dropdown when the user clicks outside it.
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

  // Function to update a specific field in the draft book
  function updateField(field: "title" | "author" | "genre" | "description" | "condition", value: string | string[]) {
    setDraft((currentBook) => ({ ...currentBook, [field]: value }));
  }

  // Function to toggle a genre in the draft book's genre array
  function toggleGenre(genre: string) {
    setDraft((currentBook) => ({
      ...currentBook,
      genre: currentBook.genre.includes(genre)
        ? currentBook.genre.filter((g) => g !== genre)
        : [...currentBook.genre, genre],
    }));
  }

  // Function to toggle the selection of an existing book
  function toggleExistingBook(bookId: Book["id"]) {
    setSelectedExistingBookIds((selectedIds) =>
      selectedIds.includes(bookId)
        ? selectedIds.filter((selectedId) => selectedId !== bookId)
        : [...selectedIds, bookId],
    );
  }
  // Open the confirmation before adding the selected books.
  function saveSelectedExistingBooks() {
    setIsExistingBooksConfirmationOpen(true);
  }
  //Using useState to allow rendering of the confirmation message before adding the selected books to the shelf.
  //note: we can add animation later of the book something like flying to the shelf when the user clicks on the confirm button. uesr friendly animation.
  if (isExistingBooksConfirmationOpen) {
    return (
      <ConfirmationMessage
        actionType="inform&confirmation"
        message="Adding the selected books?"
        confirmationMessage={`Do you want to add the selected books to this shelf ?`}
        confirmLabel="Add books"
        cancelLabel="Cancel"
        affirmationMessage="The selected books have been added to your library."
        onConfirm={() => {
          ownedBooks
            .filter((ownedBook) => selectedExistingBookIds.includes(ownedBook.id))
            .forEach((ownedBook) => onSave(ownedBook, shelfId));
          setIsExistingBooksConfirmationOpen(false);
        }}
        onCancel={() => setIsExistingBooksConfirmationOpen(false)}
      />
    )
  }

  // Function to handle form submission
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsAddEditBookConfirmationOpen(true);
  }

  // Using useState to allow rendering of the confirmation message before adding or editing the book.
  if (isAddEditBookConfirmationOpen) {
    return (
      <ConfirmationMessage
        actionType="inform&confirmation"
        message={book && actionType === "edit" ? `Saving changes made to "${book.title}"?` : `Adding ${book?.title || "a book"} to shelf?`}
        confirmationMessage={book && actionType === "edit" ? "Do you want to save the changes to this book?" : "Do you want to add this book to your shelf?"}
        confirmLabel={book && actionType === "edit" ? "Save changes" : "Add book"}
        cancelLabel="Cancel"
        affirmationMessage={book && actionType === "edit" ? "The changes to the book have been saved." : "The book has been added to your shelf."}
        onConfirm={() => {
          // Ensure that at least one genre is selected before saving - note: delete this later it is a backend issue
          if (draft.genre.length === 0) {
            setIsGenreOpen(true);
            return;
          }
          onSave(draft, shelfId);
          setIsAddEditBookConfirmationOpen(false);
        }}
        onCancel={() => setIsAddEditBookConfirmationOpen(false)}
      />
    )
  }
  // Function to save the book image and update the draft book's photo
  function saveBookImage(image: string) {
    setDraft((currentBook) => ({ ...currentBook, photo: image }));
    setIsImageEditorOpen(false);
  }
  // Function to set the status of the draft book and handle price accordingly
  function setStatus(status: Book["status"]) {
    setDraft((currentBook) => status === "sale"
      ? { ...currentBook, status, price: currentBook.status === "sale" ? currentBook.price : "$0" }
      : { ...currentBook, status });
  }

  //first screen for adding book to shelf/library
  // Render logic based on the creation mode for adding book to shelf/library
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
  // Render logic for adding an existing book to the shelf/library
  if (creationMode === "existing") {
    return (
      <>
        <section className={styles.form}>
          <div className={styles.heading}><div><p className={styles.eyebrow}>Your books</p><h2>Choose a book</h2></div></div>
          <label>Which shelf?

            <select value={shelfId} onChange={(event) => setShelfId(event.target.value as ShelfIdBrand)} required>
              {userShelves.map((shelfOption) => <option key={shelfOption.id} value={shelfOption.id}>{shelfOption.name}</option>)}
            </select></label>

          <div className={styles.existingBookSection}>
            <span className={styles.existingBookLabel}>Select books</span>
            <div className={styles.existingBookList}>
              {ownedBooks.map((ownedBook) => (
                <label key={ownedBook.id} className={styles.existingBookOption}>
                  <input
                    type="checkbox"
                    checked={selectedExistingBookIds.includes(ownedBook.id)}
                    onChange={() => toggleExistingBook(ownedBook.id)}
                  />
                  <span>{ownedBook.title}<small>{ownedBook.author}</small></span>
                </label>
              ))}
            </div>
          </div>
          <div className={styles.actions}>
            <button type="button" className={styles.cancelButton} onClick={() => setCreationMode("choice")}>Back</button>
            <button type="button" className={styles.saveButton} onClick={saveSelectedExistingBooks} disabled={!selectedExistingBookIds.length}>Save changes</button>
          </div>
        </section>
      </>
    );
  }

  // Render logic for adding or editing a new book
  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <div className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>Your shelf, your story</p>
          <h2>{book && actionType === "edit" ? "Edit book" : "Add a physical book"}</h2>
        </div>
        <button type="button" className={styles.closeButton} onClick={onCancel} aria-label="Close edit form">X</button>
      </div>
      {/* Title */}
      <label>Title<input placeholder="The book's title" value={draft.title} onChange={(event) => updateField("title", event.target.value)} required /></label>
      {/* Author */}
      <label>Author<input placeholder="Who wrote it?" value={draft.author} onChange={(event) => updateField("author", event.target.value)} required /></label>

      {/* Genre */}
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

        {/* Condition */}
        <label>Condition<select value={draft.condition} onChange={(event) => updateField("condition", event.target.value)}>
          <option>Like new</option><option>Very good</option><option>Good</option><option>Well loved</option>
        </select></label>
      </div>

      {/* Shelf selection */}
      <label>Which shelf?<select value={shelfId} onChange={(event) => setShelfId(event.target.value as ShelfIdBrand)} required>
        {userShelves.map((shelfOption) => <option key={shelfOption.id} value={shelfOption.id}>{shelfOption.name}</option>)}
      </select></label>

      {/* Status chooser */}
      <div className={styles.statusChooser}>
        <span>Offering</span>
        <div className={styles.statusButtons}>
          <button type="button" className={draft.status === "sale" ? styles.selected : ""} onClick={() => setStatus("sale")}>For sale</button>
          <button type="button" className={draft.status === "free" ? styles.selected : ""} onClick={() => setStatus("free")}>Free / giveaway</button>
          <button type="button" className={draft.status === "display" ? styles.selected : ""} onClick={() => setStatus("display")}>Display only</button>
        </div>
        {draft.status === "sale" && <label className={styles.priceField}>Price<input value={draft.price} onChange={(event) => setDraft((currentBook) => currentBook.status === "sale" ? { ...currentBook, price: event.target.value } : currentBook)} placeholder="$0" required /></label>}
      </div>

      {/* A little note */}
      <label>A little note<textarea placeholder="What should its next reader know?" value={draft.description} onChange={(event) => updateField("description", event.target.value)} rows={3} /></label>

      {/* Image section */}
      <div className={styles.imageSection}>
        <img src={draft.photo || DEFAULT_BOOK_IMAGE} alt="Book preview" className={styles.imagePreview} />
        <div>
          <button type="button" className={styles.changeImageButton} onClick={() => setIsImageEditorOpen(true)}>Change photo</button>
          {draft.photo !== DEFAULT_BOOK_IMAGE && <button type="button" className={styles.changeImageButton} onClick={() => setDraft((currentBook) => ({ ...currentBook, photo: DEFAULT_BOOK_IMAGE }))}>Remove photo</button>}
        </div>
      </div>

      {/* Action buttons */}
      <div className={styles.actions}>
        <button type="button" className={styles.cancelButton} onClick={onCancel}>Cancel</button>
        <button type="submit" className={styles.saveButton}>{book && actionType === "edit" ? "Save changes" : "Put on shelf"}</button>
      </div>
      {/* Image editor */}
      {isImageEditorOpen && <UpdateUploadImage imageType="book" onSave={saveBookImage} onCancel={() => setIsImageEditorOpen(false)} />}
    </form>
  );
}
