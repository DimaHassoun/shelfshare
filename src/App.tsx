import ShelfRow from "./components/ShelfRow/ShelfRow.tsx"
import type { Book } from "./types/book.ts"
import type { Shelf } from "./types/shelf.ts"
import { mockBooks } from "./data/mockBooks"
import { mockShelves } from "./data/mockShelf.ts"
import { mockBookShelf } from "./data/mockBookShelf.ts"
import { useState } from "react"

function App() {
  const [bookShelfs,setBookShelfs]=useState(mockBookShelf);
  const me = "1";//current user
  // a way to save for each shelf its books
  type ShelfAndItsBooks = {
    shelf: Shelf;
    Books: Book[];
  }
  // fill shelfs books
  const shelvesAndBooks: ShelfAndItsBooks[] = mockShelves.map((shelf) => ({
    shelf,
    Books: mockBooks.filter((book) =>
      bookShelfs.some(
        //join 
        (bs) => bs.shelfId === shelf.id && bs.bookId === book.id
      )
    ),
  }));

  return <>
    <div >
      {shelvesAndBooks.map((bs) => (
        <ShelfRow key={bs.shelf.id} books={bs.Books} bookshelf={bs.shelf} Me={me} theRelationship={bookShelfs} setBookShelfs={setBookShelfs} />
      ))}
    </div>
  </>
}
export default App