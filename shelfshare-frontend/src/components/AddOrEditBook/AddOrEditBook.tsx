//imports
//react
import { useState, useEffect, type FormEvent } from "react";
import { DEFAULT_BOOK_IMAGE } from "../../constants/images.ts";
//types
import type { ShelfIdBrand } from "../../types/brand.ts";
import type { Book, NewBook } from "../../types/book.ts";
import { getBookError } from "../../types/book.ts";
import { useAppDispatch, useAppSelector } from "../../Store/hooks.ts";
//store
import {
  selectOwnerBookCount,
} from "../../Store/sliceOwnerBooks.ts";
import { loadOwnShelves, selectOwnShelves } from "../../Store/sliceOwnShelves.ts";
import { fetchOwnerBooks } from "../../api/bookApi.ts";
import { toUiError, type UiError } from "../../api/http.ts";
import { toSearchTerm } from "../../utils/searchTerm.ts";
//my component
import BookForm from "./BookForm.tsx";
import ExistingBookPicker from "./ExistingBookPicker.tsx";
//styles
import styles from "./AddOrEditBook.module.css";
import useViewHeadingFocus from "../../hooks/useViewHeadingFocus.ts";

/** Inputs and callbacks for creating or editing a book. */
type Props = {
  onCancel: () => void;
} & (
    | {
      actionType: "add";
      book?: Book;
      BookShelfId?: ShelfIdBrand;
      onSaveExistingBooks: (bookIds: Book["id"][], shelfId: ShelfIdBrand) => Promise<void>;
      onCreateBook: (book: NewBook, shelfId: ShelfIdBrand) => Promise<void>;
    }
    | {
      actionType: "edit";
      book: Book;
      BookShelfId?: never;
      onSave: (book: Book) => Promise<void>;
    }
  );

/** Screens in the add-book flow; editing an existing book opens the form directly. */
type View = "choice" | "existing" | "form";

/** Coordinates adding or editing a book, including choosing an existing book to add to a shelf. */
export default function AddOrEditBook(props: Props) {
  const { actionType, book, onCancel } = props;
  const BookShelfId = props.actionType === "add" ? props.BookShelfId : undefined;
  const dispatch = useAppDispatch();
  const ownShelves = useAppSelector(selectOwnShelves);
  const userShelves = ownShelves.items;
  const [isSubmitting, setIsSubmitting] = useState(false);

  // The sidebar normally loaded them already; this covers the case where it did not.
  useEffect(() => {
    if (ownShelves.status === "idle") dispatch(loadOwnShelves());
  }, [ownShelves.status, dispatch]);

  // State variables for managing the form and its fields
  const [view, setView] = useState<View>(book && actionType === "edit" ? "form" : "choice");
  useViewHeadingFocus(view);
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
  const [existingSearch, setExistingSearch] = useState("");
  const [existingPage, setExistingPage] = useState(0);
  const [picker, setPicker] = useState<{
    items: Book[];
    page: number;
    totalPages: number;
    status: "idle" | "loading" | "succeeded" | "failed";
    error: UiError | null;
  }>({
    items: [],
    page: 0,
    totalPages: 0,
    status: "idle",
    error: null,
  });

  // Every book the user owns comes from the server (GET /api/books/mine), loaded when the picker opens.
  const ownerBookCount = useAppSelector(selectOwnerBookCount);

  useEffect(() => {
    if (view !== "existing") return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      
      setPicker((current) => ({
        ...current,
        status: current.items.length ? "succeeded" : "loading",
        error: null,
      }));
      fetchOwnerBooks({
        page: existingPage,
        size: 24,
        sort: "TITLE",
        direction: "ASC",
        q: toSearchTerm(existingSearch),
      }, controller.signal)
        .then((page) => {
          setPicker({
            items: page.items,
            page: page.page,
            totalPages: page.totalPages,
            status: "succeeded",
            error: null,
          });
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          setPicker((current) => ({
            ...current,
            status: "failed",
            error: toUiError(error),
          }));
        });
    }, 300);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [view, existingPage, existingSearch]);

  const pickableBooks = picker.items;
  const isLoadingOwned = picker.status === "idle" || picker.status === "loading";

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

  /** Sends the selected books to the server; the parent closes the modal after success. */
  async function saveSelectedExistingBooks() {
    if (props.actionType !== "add" || isSubmitting) return;
    if (!validateShelf("Select a shelf before adding books.")) return;
    if (!shelfId) return;
    const ids = selectedExistingBookIds;
    if (!ids.length) return;

    setIsSubmitting(true);
    try {
      await props.onSaveExistingBooks(ids, shelfId);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Something went wrong on our side.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    if (actionType === "add" && !validateShelf("Select a shelf before adding a book.")) return;

    const bookDraft = { ...draft, description: draft.description.trim() };
    const validationError = getBookError(bookDraft);
    if (validationError) {
      setFormError(validationError);
      return;
    }
    setFormError("");

    if (props.actionType === "edit") {
      if (!book) return;
      setIsSubmitting(true);
      try {
        if (draft.status === "sale") {
          await props.onSave({ ...bookDraft, id: book.id, ownerUsername: book.ownerUsername, status: "sale", price: draft.price ?? "₪0" });
        } else {
          const { price, ...bookDetails } = bookDraft;
          void price;
          await props.onSave({ ...bookDetails, id: book.id, ownerUsername: book.ownerUsername, status: draft.status });
        }
      } catch (error) {
        setFormError(error instanceof Error ? error.message : "Something went wrong on our side.");
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (!shelfId) return;
    setIsSubmitting(true);
    try {
      await props.onCreateBook(bookDraft, shelfId); // the modal closes itself after success
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Something went wrong on our side.");
    } finally {
      setIsSubmitting(false);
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
    const hasNoBooks = (ownerBookCount ?? 0) === 0;
    return (
      <section className={styles.form}>
        <div className={styles.heading}>
          <div><p className={styles.eyebrow}>Add to your library</p><h2 data-view-heading tabIndex={-1}>What would you like to add?</h2></div>
        </div>
        <button type="button" className={styles.saveButton} onClick={() => setView("existing")} disabled={hasNoBooks}>Add an existing book</button>
        <button type="button" className={styles.changeImageButton} onClick={() => setView("form")}>Add a new book</button>
        {hasNoBooks && <p>You do not own any other books yet.</p>}
        <button type="button" className={styles.cancelButton} onClick={onCancel}>Cancel</button>
      </section>
    );
  }
  /*Render logic for adding an existing book to the shelf */
  if (view === "existing") {
    return (
      <ExistingBookPicker
        books={pickableBooks}
        shelves={userShelves}
        shelfId={shelfId}
        selectedBookIds={selectedExistingBookIds}
        error={formError || (picker.status === "failed" ? (picker.error?.message ?? "Your books could not be loaded.") : "")}
        isLoading={isLoadingOwned}
        isSaving={isSubmitting}
        onShelfChange={(nextShelfId) => { setShelfId(nextShelfId); setFormError(""); }}
        onToggleBook={toggleExistingBook}
        onSave={() => { void saveSelectedExistingBooks(); }}
        onBack={() => setView("choice")}
        searchText={existingSearch}
        page={picker.page}
        totalPages={picker.totalPages}
        onSearchChange={(value) => {
          setExistingSearch(value);
          setExistingPage(0);
        }}
        onPreviousPage={() => setExistingPage((page) => Math.max(0, page - 1))}
        onNextPage={() => setExistingPage((page) => Math.min(Math.max(0, picker.totalPages - 1), page + 1))}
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
        isSubmitting={isSubmitting}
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
        isSubmitting={isSubmitting}
      />
    )
  );
}