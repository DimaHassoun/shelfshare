import { useDispatch } from "react-redux"
import type { Book } from "../types/book"
import type { ShelfIdBrand, UserIdBrand } from "../types/brand"
import { addBookToShelf } from "../Store/sliceBookShelf"
import { addBook } from "../Store/sliceBook"

type Props = {
  currentOwnerId: UserIdBrand
}
export default function useAddBook({ currentOwnerId }: Props) {

  const dispatch = useDispatch();
  /*========================================================Add==Remove==Update========================================================= */
  function saveNewBook(book: Book, shelfId?: ShelfIdBrand) {
    if (book.id !== "new-book") {
      dispatch(addBookToShelf({ bookId: book.id, shelfId }));
      return;
    }
    const newBook = { ...book, id: `book-${Date.now()}` as Book["id"], ownerId: currentOwnerId };
    dispatch(addBook(newBook));
    dispatch(addBookToShelf({ bookId: newBook.id, shelfId }));
    return;
  }
  return { saveNewBook };
}


