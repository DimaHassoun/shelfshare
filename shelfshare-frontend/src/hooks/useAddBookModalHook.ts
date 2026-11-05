
import { useState } from "react";
import type { Book } from "../types/book.ts";
import { useDispatch } from "react-redux";
import type { ShelfIdBrand } from "../types/brand"
import { addBookToShelf } from "../Store/sliceBookShelf"
import { addBook } from "../Store/sliceBook"

/**
 * Manages the add-book modal and saves new books or links existing books to a shelf.
 * The supplied user ID is assigned as the owner of newly created books.
 */
export default function useAddBookModal(currentUserId: string) {
    const dispatch = useDispatch();
    const [isAddBookOpen, setIsAddBookOpen] = useState(false);

    const openAddBook = () => setIsAddBookOpen(true);
    const closeAddBook = () => setIsAddBookOpen(false);

    /** Save the book to the selected shelf, then close the modal. */
    function saveNewBook(book: Book, shelfId?: ShelfIdBrand) {
        // A book must have a target shelf before it can be saved.
        if (!shelfId) return;

        // Existing books only need a shelf link; drafts need a permanent ID and owner.
        if (book.id !== "new-book") {
            dispatch(addBookToShelf({ bookId: book.id, shelfId }));
            setIsAddBookOpen(false);
            return;
        }
        const newBook = { ...book, id: `book-${Date.now()}` as Book["id"], ownerId: currentUserId };
        dispatch(addBook(newBook));
        dispatch(addBookToShelf({ bookId: newBook.id, shelfId }));
        setIsAddBookOpen(false);
        return;
    }

    /** Exposes modal controls and the save handler to the consuming page. */
    return { isAddBookOpen, openAddBook, closeAddBook, saveNewBook };
}