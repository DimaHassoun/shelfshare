import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import ShelfRow from "../../components/ShelfRow/ShelfRow.tsx";
import styles from "./FullShelfPage.module.css";
import type { ShelfIdBrand } from "../../types/brand.ts";
import type { Shelf } from "../../types/shelf.ts";
import type { Book } from "../../types/book.ts";

const ROWSHELVES_PER_PAGE = 4;

export default function FullShelfPage() {
  const { shelfId: shelfIdParam } = useParams();
  const shelfId = shelfIdParam as ShelfIdBrand;
  const shelvesRef = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(1);
  const [booksPerRow, setBooksPerRow] = useState(1);
  const shelves = useSelector((state: any) => state.shelfs.mockShelves) as Shelf[];
  const links = useSelector((state: any) => state.linkBookSelf.mockBookShelf);
  const allBooks = useSelector((state: any) => state.books.mockBooks) as Book[];
  const shelf = shelves.find((entry) => entry.id === shelfId);

  const shelfBooks = links
    .filter((link: { shelfId: ShelfIdBrand }) => link.shelfId === shelfId)
    .map((link: { bookId: string }) => allBooks.find((book) => book.id === link.bookId))
    .filter((book: Book | undefined): book is Book => Boolean(book));

  useEffect(() => {
    const shelvesElement = shelvesRef.current;
    if (!shelvesElement) return;

    const updateBooksPerRow = () => {
      const gap = Math.min(27, Math.max(12, window.innerWidth * 0.021));
      const cardWidth = 200;
      const availableWidth = shelvesElement.clientWidth * 0.88;
      const bookCount = Math.max(1, Math.floor((availableWidth + gap) / (cardWidth + gap)));

      setBooksPerRow(bookCount);
    };

    updateBooksPerRow();
    const observer = new ResizeObserver(updateBooksPerRow);
    observer.observe(shelvesElement);

    return () => observer.disconnect();
  }, []);

  const bookRows = Array.from(
    { length: Math.ceil(shelfBooks.length / booksPerRow) },
    (_, rowIndex) => shelfBooks.slice(rowIndex * booksPerRow, (rowIndex + 1) * booksPerRow),
  );
  const pageCount = Math.max(1, Math.ceil(bookRows.length / ROWSHELVES_PER_PAGE));
  const visibleBookRows = bookRows.slice(
    (page - 1) * ROWSHELVES_PER_PAGE,
    page * ROWSHELVES_PER_PAGE,
  );

  return (
    <div className={styles.libraryPage}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>The Collection</p>
          <h1>{shelf?.name ?? "Shelf not found"}</h1>
          <p className={styles.subtext}>Every volume on this shelf</p>
        </div>
        <div className={styles.volumeCount}>
          <strong>{shelfBooks.length}</strong>
          <span>volumes</span>
        </div>
      </header>

      <div className={styles.shelves} ref={shelvesRef}>
        {shelf && visibleBookRows.length ? (
          visibleBookRows.map((rowBooks, rowIndex) => (
            <ShelfRow
              key={`${shelf.id}-row-${(page - 1) * ROWSHELVES_PER_PAGE + rowIndex}`}
              books={rowBooks}
              bookshelf={shelf}
              FullVisible={true}
            />
          ))
        ) : (
          <div className={styles.emptyState}>
            {shelf ? "This shelf is waiting for a book." : "This shelf could not be found."}
          </div>
        )}
      </div>

      {pageCount > 1 && (
        <nav className={styles.pagination} aria-label="Shelf rows pages">
          <button
            type="button"
            onClick={() => setPage((currentPage) => Math.max(1, currentPage - 1))}
            disabled={page === 1}
            aria-label="Previous page"
          >
            <ArrowLeft size={16} />
          </button>
          <span>Page {page} of {pageCount}</span>
          <button
            type="button"
            onClick={() => setPage((currentPage) => Math.min(pageCount, currentPage + 1))}
            disabled={page === pageCount}
            aria-label="Next page"
          >
            <ArrowRight size={16} />
          </button>
        </nav>
      )}
    </div>
  );
}
