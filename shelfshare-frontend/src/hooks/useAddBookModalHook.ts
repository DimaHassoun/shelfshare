
import { useState } from "react";
import type { Book } from "../types/book.ts";
import { useDispatch } from "react-redux";
import type { ShelfIdBrand } from "../types/brand"
import { addBookToShelf } from "../Store/sliceBookShelf"
import { addBook } from "../Store/sliceBook"

export default function useAddBookModal(currentUserId: string, shelfId?: ShelfIdBrand) {
    const dispatch = useDispatch();
    const [isAddBookOpen, setIsAddBookOpen] = useState(false);

    const openAddBook = () => setIsAddBookOpen(true);
    const closeAddBook = () => setIsAddBookOpen(false);

    function saveNewBook(book: Book, shelfId?: ShelfIdBrand) {
        if (!shelfId) return;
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

    return { isAddBookOpen, openAddBook, closeAddBook, saveNewBook };
}