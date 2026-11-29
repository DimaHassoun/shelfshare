//imports
//react
import { useState, type FormEvent } from "react";
import { DEFAULT_BOOK_IMAGE } from "../../constants/images.ts";
//types
import type { ShelfIdBrand } from "../../types/brand.ts";
import { getPriceError } from "../../types/book.ts";
import type { Book, NewBook } from "../../types/book.ts";
import { useCurrentUserId, useAppSelector } from "../../Store/hooks.ts";
//store
import { selectAllBooksByUserId } from "../../Store/sliceBook.ts";
import { selectShelvesByUserId } from "../../Store/sliceShelf.ts";
//my component
import BookForm from "./BookForm.tsx";
import ExistingBookPicker from "./ExistingBookPicker.tsx";
//styles
import styles from "./AddOrEditBook.module.css";

/** Inputs and callbacks for creating or editing a book. */
type Props = {
  onCancel: () => void;
} & (
  | {
      actionType: "add";
      book?: Book;
      BookShelfId?: ShelfIdBrand;
      onSaveExistingBooks: (bookIds: Book["id"][], shelfId: ShelfIdBrand) => void;
      onCreateBook: (book: NewBook, shelfId: ShelfIdBrand) => void;
    }
  | {
      actionType: "edit";
      book: Book;
      BookShelfId?: never;
      onSave: (book: Book) => void;
    }
);

/** Screens in the add-book flow; editing an existing book opens the form directly. */
type View = "choice" | "existing" | "form";

/** Coordinates adding or editing a book, including choosing an existing book to add to a shelf. */
export default function AddOrEditBook(props: Props) {
  const { actionType, book, onCancel } = props;
  const BookShelfId = props.actionType === "add" ? props.BookShelfId : undefined;
  const ownerId = useCurrentUserId();
  // Get the user's shelves from the Redux store
  const userShelves = useAppSelector((state) => selectShelvesByUserId(state, ownerId));
  // Get all books owned by the user from the Redux store
  const ownedBooks = useAppSelector((state) => selectAllBooksByUserId(state, ownerId));
  // State variables for managing the form and its fields
  const [view, setView] = useState<View>(book && actionType === "edit" ? "form" : "choice");
  // State for the draft book being edited or created
  const [draft, setDraft] = useState<NewBook>(book ? {
    ...book,
    photo: book.photo || DEFAULT_BOOK_IMAGE,
  } : {
    title: "",
    author: "",
    genre: [],
    description: "",
    condition: "Very good",
    status: "sale",
    price: "₪0",
    createdAt: "Just now",
    photo: DEFAULT_BOOK_IMAGE,
  });
  // Only the add flow assigns a shelf; editing never changes shelf membership.
  const [shelfId, setShelfId] = useState<ShelfIdBrand | undefined>(() =>
    actionType === "add"
      ? userShelves.some((shelf) => shelf.id === BookShelfId) ? BookShelfId : userShelves[0]?.id
      : undefined,
  );
  const [formError, setFormError] = useState("");
  const [selectedExistingBookIds, setSelectedExistingBookIds] = useState<Book["id"][]>([]);

  // Update editable fields while retaining the rest of the draft book.
  function updateField(field: "title" | "author" | "genre" | "description" | "condition", value: string | string[]) {
    setDraft((currentBook) => ({ ...currentBook, [field]: value }));
  }

  /** Adds or removes one genre from the current book draft. */
  function toggleGenre(genre: string) {
    setDraft((currentBook) => ({
      ...currentBook,
      genre: currentBook.genre.includes(genre)
        ? currentBook.genre.filter((currentGenre) => currentGenre !== genre)
        : [...currentBook.genre, genre],
    }));
  }

  /** Toggles whether an already-owned book will be linked to the selected shelf. */
  function toggleExistingBook(bookId: Book["id"]) {
    setSelectedExistingBookIds((selectedIds) =>
      selectedIds.includes(bookId)
        ? selectedIds.filter((selectedId) => selectedId !== bookId)
        : [...selectedIds, bookId],
    );
  }

  // Validate the required shelf before adding a new or existing book.
  function validateShelf(errorMessage: string) {
    if (!shelfId || !userShelves.some((shelf) => shelf.id === shelfId)) {
      setFormError(errorMessage);
      return false;
    }
    setFormError("");
    return true;
  }

  /** Links the selected books to the shelf after validating that it still exists. */
  function saveSelectedExistingBooks() {
    if (props.actionType !== "add") return;
    if (!validateShelf("Select a shelf before adding books.")) return;
    if (!shelfId) return;
    const selectedBooks = ownedBooks.filter((ownedBook) => selectedExistingBookIds.includes(ownedBook.id));
    if (selectedBooks.length) props.onSaveExistingBooks(selectedBooks.map((ownedBook) => ownedBook.id), shelfId);
  }

  /** Validates required book details before passing the draft to the parent for saving. */
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (actionType === "add" && !validateShelf("Select a shelf before adding a book.")) return;
    const description = draft.description.trim();
    if (!description) {
      setFormError("Description is required.");
      return;
    }
    const bookDraft = { ...draft, description };
    if (draft.genre.length === 0) {
      setFormError("Select at least one genre.");
      return;
    }
    if (draft.status === "sale") {
      const priceError = getPriceError(draft.price ?? "");
      if (priceError) {
        setFormError(priceError);
        return;
      }
    }
    if (props.actionType === "edit") {
      if (!book) return;
      if (draft.status === "sale") {
        props.onSave({ ...bookDraft, id: book.id, ownerId: book.ownerId, status: "sale", price: draft.price ?? "₪0" });
      } else {
        const { price, ...bookDetails } = bookDraft;
        void price;
        props.onSave({ ...bookDetails, id: book.id, ownerId: book.ownerId, status: draft.status });
      }
    } else {
      if (!shelfId) return;
      props.onCreateBook(bookDraft, shelfId);
    }
  }

  /** Resets the price when changing from a non-sale status back to a sale. */
  function setStatus(status: Book["status"]) {
    setDraft((currentBook) => {
      if (status === "sale") {
        return { ...currentBook, status, price: currentBook.price ?? "₪0" };
      }
      const nextBook = { ...currentBook, status };
      delete nextBook.price;
      return nextBook;
    });
  }
  /*Render logic based on the creation mode for adding book to shelf*/
  if (view === "choice") {
    return (
      <section className={styles.form}>
        <div className={styles.heading}>
          <div><p className={styles.eyebrow}>Add to your library</p><h2>What would you like to add?</h2></div>
        </div>
        <button type="button" className={styles.saveButton} onClick={() => setView("existing")} disabled={!ownedBooks.length}>Add an existing book</button>
        <button type="button" className={styles.changeImageButton} onClick={() => setView("form")}>Add a new book</button>
        {!ownedBooks.length && <p>You do not own any other books yet.</p>}
        <button type="button" className={styles.cancelButton} onClick={onCancel}>Cancel</button>
      </section>
    );
  }
  /*Render logic for adding an existing book to the shelf */
  if (view === "existing") {
    return (
      <ExistingBookPicker
        books={ownedBooks}
        shelves={userShelves}
        shelfId={shelfId}
        selectedBookIds={selectedExistingBookIds}
        error={formError}
        onShelfChange={(nextShelfId) => { setShelfId(nextShelfId); setFormError(""); }}
        onToggleBook={toggleExistingBook}
        onSave={saveSelectedExistingBooks}
        onBack={() => setView("choice")}
      />
    );
  }
  /* Render logic for adding or editing a new book */
  return (
    actionType === "add" ? (
      <BookForm
        actionType="add"
        book={book}
        draft={draft}
        shelves={userShelves}
        shelfId={shelfId}
        error={formError}
        onSubmit={handleSubmit}
        onCancel={onCancel}
        onShelfChange={(nextShelfId) => { setShelfId(nextShelfId); setFormError(""); }}
        onFieldChange={updateField}
        onGenreToggle={toggleGenre}
        onStatusChange={setStatus}
        onPriceChange={(price) => setDraft((currentBook) =>
          currentBook.status === "sale" ? { ...currentBook, price } : currentBook,
        )}
        onPhotoChange={(photo) => setDraft((currentBook) => ({ ...currentBook, photo }))}
        onErrorClear={() => setFormError("")}
      />
    ) : (
      <BookForm
        actionType="edit"
        book={book}
        draft={draft}
        error={formError}
        onSubmit={handleSubmit}
        onCancel={onCancel}
        onFieldChange={updateField}
        onGenreToggle={toggleGenre}
        onStatusChange={setStatus}
        onPriceChange={(price) => setDraft((currentBook) =>
          currentBook.status === "sale" ? { ...currentBook, price } : currentBook,
        )}
        onPhotoChange={(photo) => setDraft((currentBook) => ({ ...currentBook, photo }))}
        onErrorClear={() => setFormError("")}
      />
    )
  );
}
