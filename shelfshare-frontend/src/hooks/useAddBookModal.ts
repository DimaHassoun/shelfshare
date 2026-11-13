
import { useState } from "react";
import type { Book, NewBook } from "../types/book.ts";
import { useAppDispatch, useAppSelector } from "../Store/hooks.ts";
import type { ShelfIdBrand, UserIdBrand } from "../types/brand";
import { addBooksToShelf } from "../Store/sliceBookShelf.ts"
import { createBook } from "../Store/sliceBook.ts"
import { selectShelvesByUserId } from "../Store/sliceShelf.ts";
import { notifyToast } from "../utils/toastEvents.ts";

/**
 * Manages the add-book modal and saves new books or links existing books to a shelf.
 * The supplied user ID is assigned as the owner of newly created books.
 */
export default function useAddBookModal(currentUserId: UserIdBrand) {
    const dispatch = useAppDispatch();
    const userShelves = useAppSelector((state) => selectShelvesByUserId(state, currentUserId));
    const [isAddBookOpen, setIsAddBookOpen] = useState(false);

    const openAddBook = () => {
        if (!userShelves.length) {
            notifyToast("Create a shelf first before adding a book.", "error");
        } else {
            setIsAddBookOpen(true);
        }
    };
    const closeAddBook = () => setIsAddBookOpen(false);

    /** Save a new book and its shelf link, then close the modal. */
    function saveBookToShelf(book: NewBook, shelfId?: ShelfIdBrand) {
        if (!shelfId || !userShelves.some((shelf) => shelf.id === shelfId)) {
            notifyToast("Select a valid shelf before adding a book.", "error");
            setIsAddBookOpen(false);
        } else {
            dispatch(createBook({ book, ownerId: currentUserId, shelfId }));
            notifyToast("Book added to the shelf.");
            setIsAddBookOpen(false);
        }
    }

    /** Link selected existing books to the selected shelf in one store operation. */
    function saveExistingBooksToShelf(bookIds: Book["id"][], shelfId?: ShelfIdBrand) {
        if (!shelfId || !userShelves.some((shelf) => shelf.id === shelfId)) {
            notifyToast("Select a valid shelf before adding a book.", "error");
            setIsAddBookOpen(false);
        } else {
            dispatch(addBooksToShelf({ bookIds, shelfId }));
            notifyToast("Selected books added to the shelf.");
            setIsAddBookOpen(false);
        }
    }

    /** Exposes modal controls and the save handler to the consuming page. */
    return { isAddBookOpen, openAddBook, closeAddBook, saveBookToShelf, saveExistingBooksToShelf };
}