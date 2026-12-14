import { useState } from "react";
import type { Book, NewBook } from "../types/book.ts";
import { getBookError } from "../types/book.ts";
import { useAppDispatch, useAppSelector } from "../Store/hooks.ts";
import type { ShelfIdBrand } from "../types/brand.ts";
import { selectOwnShelves } from "../Store/sliceOwnShelves.ts";
import { createBookOnShelf, placeBooksOnShelf } from "../Store/sliceBooksShelf.ts";
import { getFieldErrorMessages, getUiErrorMessage } from "../api/http.ts";
import { notifyToast } from "../utils/toastEvents.ts";
import type { ShelfBooksQuery } from "../api/booksShelfApi.ts";

/** The first field message if the server named a field, otherwise the generic message. */
function createErrorMessage(error: unknown): string {
  return Object.values(getFieldErrorMessages(error))[0] ?? getUiErrorMessage(error);
}

/** Manages the add-book modal. Shelves are the server's own shelves; the owner is never sent. */
export default function useAddBookModal(currentQuery: ShelfBooksQuery = {}, isAllBooks = false) {
  const dispatch = useAppDispatch();
  const { items: userShelves } = useAppSelector(selectOwnShelves);
  const [isAddBookOpen, setIsAddBookOpen] = useState(false);

  const openAddBook = () => {
    if (!userShelves.length) notifyToast("Create a shelf first before adding a book.", "error");
    else setIsAddBookOpen(true);
  };
  const closeAddBook = () => setIsAddBookOpen(false);

  /** Rejects with an Error whose message the form shows inline. Closes only after the server answered. */
  async function saveBookToShelf(book: NewBook, shelfId: ShelfIdBrand): Promise<void> {
    if (!shelfId || !userShelves.some((shelf) => shelf.id === shelfId)) {
      throw new Error("Select a valid shelf before adding a book.");
    }
    const validationError = getBookError(book);
    if (validationError) throw new Error(validationError);

    try {
      await dispatch(createBookOnShelf({ shelfId, book, query: currentQuery, isAllBooks })).unwrap();
    } catch (error) {
      throw new Error(createErrorMessage(error), { cause: error });
    }
    notifyToast("Book added to the shelf.");
    setIsAddBookOpen(false);
  }


  /** Places existing books on a shelf. Rejects with an inline-safe Error only when nothing was placed. */
  async function saveExistingBooksToShelf(bookIds: Book["id"][], shelfId?: ShelfIdBrand): Promise<void> {
    if (!shelfId || !userShelves.some((shelf) => shelf.id === shelfId)) {
      throw new Error("Select a valid shelf before adding books.");
    }
    if (!bookIds.length) throw new Error("Select at least one book.");

    let result: { placed: number; failed: number };
    try {
      result = await dispatch(placeBooksOnShelf({ shelfId, bookIds, query: currentQuery, isAllBooks })).unwrap();
    } catch (error) {
      throw new Error(getUiErrorMessage(error), { cause: error });
    }

    if (result.failed > 0) {
      notifyToast(`${result.placed} added, ${result.failed} could not be added. Try those again.`, "error");
    } else {
      notifyToast(result.placed === 1 ? "Book added to the shelf." : "Selected books added to the shelf.");
    }
    setIsAddBookOpen(false);
  }

  return { isAddBookOpen, openAddBook, closeAddBook, saveBookToShelf, saveExistingBooksToShelf };
}