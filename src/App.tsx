/**Created By Dima H App BookShelf*/

import { useSelector } from "react-redux";
/* import ShelfRow from "./components/ShelfRow/ShelfRow.tsx"; */
import type { Book } from "./types/book.ts";
import type { Shelf } from "./types/shelf.ts";
import type { UserIdBrand } from "./types/brand.ts";
import LibraryPage from "./pages/LibraryPage/LibraryPage.tsx";
import { useState } from "react";
import TampletPage from "./pages/TampletPage/TampletPage.tsx";

function App() {
  
  const me = "1" as UserIdBrand;
  const entriesShelves = useSelector((state: any) => state.shelfs.mockShelves);
  const entriesLinkBookSelf = useSelector((state: any) => state.linkBookSelf.mockBookShelf);
  const entriesBooks = useSelector((state: any) => state.books.mockBooks);

  //**Use State */
  const [isCollapsed, setIsCollapsed] = useState(false); 
  
  type ShelfAndItsBooks = {
    shelf: Shelf;
    Books: Book[];
  };

  const shelvesAndBooks: ShelfAndItsBooks[] = entriesShelves.map((shelf: Shelf) => ({
    shelf,
    Books: entriesBooks.filter((book: Book) =>
      entriesLinkBookSelf.some(
        (bs: { shelfId: string; bookId: string }) =>
          bs.shelfId === shelf.id && bs.bookId === book.id
      )
    ),
  }));

  return (
    <><LibraryPage UserId={me}/>
     {/* <LibraryPage UserId={me}></LibraryPage>
        <div>
        {shelvesAndBooks.map((bs) => (
          <ShelfRow key={bs.shelf.id} books={bs.Books} bookshelf={bs.shelf} UserId={me} />
        ))}
      </div> */}
    </>
  );
}

export default App;