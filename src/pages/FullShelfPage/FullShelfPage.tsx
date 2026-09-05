import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, ArrowUpDown, ChevronDown, Plus, Search, SlidersHorizontal } from "lucide-react";
import ShelfRow from "../../components/ShelfRow/ShelfRow.tsx";
import styles from "./FullShelfPage.module.css";
import type { ShelfIdBrand } from "../../types/brand.ts";
import type { Shelf } from "../../types/shelf.ts";
import type { Book } from "../../types/book.ts";
import { genreOptions } from "../../types/genres.ts";
import {  selectAllBooksByUserId } from "../../Store/sliceBook.ts";
import { selectBooksFormShelf } from "../../Store/sliceBookShelf.ts";
import { selectShelfById, selectShelvesByUserId } from "../../Store/sliceShelf.ts";
import AddOrEditBook from "../../components/AddOrEditBook/AddOrEditBook.tsx";
import useBookHook from "../../hooks/useBookHook.ts"

const ROWSHELVES_PER_PAGE = 4;
type SortOption = "dateAdded" | "title" | "author";

export default function FullShelfPage() {

  const shelvesRef = useRef<HTMLDivElement>(null);

  const { shelfId: shelfIdParam } = useParams();
  const shelfId = shelfIdParam as ShelfIdBrand;
  const isAllBooks = shelfIdParam === "all-books";
  const currentUserId = "1" as Shelf["ownerId"];

  const [page, setPage] = useState(1);
  const [booksPerRow, setBooksPerRow] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");

  const [sortBy, setSortBy] = useState<SortOption>("dateAdded");

  const [isDescending, setIsDescending] = useState(true);
  const [isRefineOpen, setIsRefineOpen] = useState(false);
  //filter
  const [statusFilter, setStatusFilter] = useState<"all" | Book["status"]>("all");
  const [genreFilter, setGenreFilter] = useState("all");

  //add book pop up window
  const [isAddBookOpen, setIsAddBookOpen] = useState(false);

  const storedShelf = useSelector((state: any) => selectShelfById(state, shelfId));
  const currentUserShelves = useSelector((state: any) => selectShelvesByUserId(state, currentUserId));
  const currentUserBooks = useSelector((state: any) => selectAllBooksByUserId(state, currentUserId));
  const shelfBooks = useSelector((state: any) =>
    selectBooksFormShelf(state, shelfId, currentUserId, isAllBooks),
  );

  const shelf = isAllBooks
    ? { id: shelfId, name: "All books", ownerId: currentUserId }
    : storedShelf;
    
  //use costum hook to add book
  const { saveNewBook } = useBookHook({ currentOwnerId: currentUserId });
  function callSaveNewBookHook(book: Book, selectedShelfId?: ShelfIdBrand) {
    if (!shelfId) return;
    saveNewBook(book, selectedShelfId);
    setIsAddBookOpen(false);
  }

  const filteredBooks = shelfBooks
    .filter((book) => {
      const searchableText = `${book.title} ${book.author}`.toLowerCase();
      return searchableText.includes(searchTerm.toLowerCase().trim())
        && (statusFilter === "all" || book.status === statusFilter)
        && (genreFilter === "all" || book.genre.includes(genreFilter));
    })
    .sort((firstBook, secondBook) => {
      const firstValue = sortBy === "dateAdded" ? firstBook.createdAt : firstBook[sortBy];
      const secondValue = sortBy === "dateAdded" ? secondBook.createdAt : secondBook[sortBy];
      return firstValue.localeCompare(secondValue) * (isDescending ? -1 : 1);
    });

  useEffect(() => {
    setPage(1);
  }, [searchTerm, sortBy, isDescending, statusFilter, genreFilter]);

  useEffect(() => {
    const shelvesElement = shelvesRef.current;
    if (!shelvesElement) return;

    const updateBooksPerRow = () => {
      const gap = Math.min(27, Math.max(12, window.innerWidth * 0.021));
      const cardWidth = 170;
      const availableWidth = shelvesElement.clientWidth * 0.88;
      const bookCount = Math.max(1, Math.floor((availableWidth + gap) / (cardWidth + gap)));

      setBooksPerRow(bookCount);
    };

    const handleWindowResize = () => {
      updateBooksPerRow();
      setPage(1);
    };

    updateBooksPerRow();
    const observer = new ResizeObserver(updateBooksPerRow);
    observer.observe(shelvesElement);
    window.addEventListener("resize", handleWindowResize);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", handleWindowResize);
    };
  }, []);

  const bookRows = Array.from(
    { length: Math.ceil(filteredBooks.length / booksPerRow) },
    (_, rowIndex) => filteredBooks.slice(rowIndex * booksPerRow, (rowIndex + 1) * booksPerRow),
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
          <div className={styles.titleRow}>
            <h1>{shelf?.name ?? "Shelf not found"}</h1>
            {shelf && <button type="button" className={styles.addBookButton} onClick={() => setIsAddBookOpen(true)}><Plus size={17} /> Add a book</button>}
          </div>
          <p className={styles.subtext}>Every volume on this shelf</p>
        </div>
        <div className={styles.volumeCount}>
          <strong>{shelfBooks.length}</strong>
          <span>volumes</span>
        </div>
      </header>

      <div className={styles.filterBar}>
        <div className={styles.searchField}>
          <Search size={14} aria-hidden="true" />
          <input
            type="search"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search by title or author..."
            aria-label="Search by title or author"
          />
        </div>
        <div className={styles.selectField}>
          <select value={sortBy} onChange={(event) => setSortBy(event.target.value as SortOption)} aria-label="Sort books">
            <option value="dateAdded">Date Added</option>
            <option value="title">Title A-Z</option>
            <option value="author">Author A-Z</option>
          </select>
          <ChevronDown size={12} aria-hidden="true" />
        </div>
        <button
          type="button"
          className={styles.iconButton}
          onClick={() => setIsDescending((descending) => !descending)}
          title={isDescending ? "Descending order" : "Ascending order"}
          aria-label={isDescending ? "Descending order" : "Ascending order"}
        >
          <ArrowUpDown size={14} className={isDescending ? styles.descending : ""} />
        </button>
        <button type="button" className={styles.refineButton} onClick={() => setIsRefineOpen((open) => !open)} aria-expanded={isRefineOpen}>
          <SlidersHorizontal size={14} /> Refine
        </button>
      </div>

      {isRefineOpen && <div className={styles.refinePanel}>
        <label>Availability
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as "all" | Book["status"])}>
            <option value="all">All books</option>
            <option value="free">Free</option>
            <option value="sale">For sale</option>
          </select>
        </label>
        <label>Genre
          <select value={genreFilter} onChange={(event) => setGenreFilter(event.target.value)}>
            <option value="all">All genres</option>
            {genreOptions.map((genre) => <option key={genre} value={genre}>{genre}</option>)}
          </select>
        </label>
        <button
          type="button"
          className={styles.clearFiltersButton}
          onClick={() => { setStatusFilter("all"); setGenreFilter("all"); }}
        >
          Clear filters
        </button>
      </div>}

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
            {shelf ? (shelfBooks.length ? "No books match these filters." : "This shelf is waiting for a book.") : "This shelf could not be found."}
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
      {isAddBookOpen && <div className={styles.bookModalBackdrop} role="presentation">
        <section className={styles.bookModal} role="dialog" aria-modal="true">
          <AddOrEditBook ownerId={currentUserId} shelves={currentUserShelves} ownedBooks={currentUserBooks} defaultShelfId={isAllBooks ? currentUserShelves[0]?.id : shelfId} onSave={callSaveNewBookHook} onCancel={() => setIsAddBookOpen(false)} />
        </section>
      </div>}
    </div>
  );
}


