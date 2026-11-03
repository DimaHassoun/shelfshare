import { useSelector } from "react-redux";
import { useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, ArrowUpDown, ChevronDown, Plus, Search, SlidersHorizontal } from "lucide-react";
import ShelfRow from "../../components/ShelfRow/ShelfRow.tsx";
import styles from "./FullShelfPage.module.css";
import type { ShelfIdBrand } from "../../types/brand.ts";
import type { Shelf } from "../../types/shelf.ts";
import { genreOptions } from "../../types/genres.ts";
import { selectAllBooksByUserId } from "../../Store/sliceBook.ts";
import { selectBooksFormShelf } from "../../Store/sliceBookShelf.ts";
import { selectShelfById, selectShelvesByUserId } from "../../Store/sliceShelf.ts";
import AddOrEditBook from "../../components/AddOrEditBook/AddOrEditBook.tsx";
import useBookFilters from "../../hooks/useFilterHook.ts";
import useResponsiveShelfPages from "../../hooks/useResponsiveShelfPagesHook.ts";
import useAddBookModal from "../../hooks/useAddBookModalHook.ts";

export default function FullShelfPage() {
  const { shelfId: shelfIdParam } = useParams();
  const shelfId = shelfIdParam as ShelfIdBrand;
  const isAllBooks = shelfIdParam === "all-books";
  const currentUserId = "1" as Shelf["ownerId"];

  const storedShelf = useSelector((state: any) => selectShelfById(state, shelfId));
  const currentUserShelves = useSelector((state: any) => selectShelvesByUserId(state, currentUserId));
  const currentUserBooks = useSelector((state: any) => selectAllBooksByUserId(state, currentUserId));
  const shelfBooks = useSelector((state: any) =>
    selectBooksFormShelf(state, shelfId, currentUserId, isAllBooks),
  );

  const shelf = isAllBooks
    ? { id: shelfId, name: "All books", ownerId: currentUserId }
    : storedShelf;

  const {
    searchTerm, setSearchTerm,
    sortBy, setSortBy,
    isDescending, setIsDescending,
    statusFilter, setStatusFilter,
    genreFilter, setGenreFilter,
    isRefineOpen, setIsRefineOpen,
    filteredBooks, clearFilters,
  } = useBookFilters(shelfBooks);

  const { shelvesRef, page, setPage, pageCount, visibleBookRows } =
    useResponsiveShelfPages(filteredBooks);
//save will be just in component AddOrEditBook only
  const { isAddBookOpen, openAddBook, closeAddBook, saveNewBook } =
    useAddBookModal(currentUserId, shelfId);

  return (
    <div className={styles.libraryPage}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>The Collection</p>
          <div className={styles.titleRow}>
            <h1>{shelf?.name ?? "Shelf not found"}</h1>
            {shelf && (
              <button type="button" className={styles.addBookButton} onClick={openAddBook}>
                <Plus size={17} /> Add a book
              </button>
            )}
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
          <select value={sortBy} onChange={(event) => setSortBy(event.target.value as typeof sortBy)} aria-label="Sort books">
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

      {isRefineOpen && (
        <div className={styles.refinePanel}>
          <label>
            Availability
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}>
              <option value="all">All books</option>
              <option value="free">Free</option>
              <option value="sale">For sale</option>
            </select>
          </label>
          <label>
            Genre
            <select value={genreFilter} onChange={(event) => setGenreFilter(event.target.value)}>
              <option value="all">All genres</option>
              {genreOptions.map((genre) => <option key={genre} value={genre}>{genre}</option>)}
            </select>
          </label>
          <button type="button" className={styles.clearFiltersButton} onClick={clearFilters}>
            Clear filters
          </button>
        </div>
      )}

      <div className={styles.shelves} ref={shelvesRef}>
        {shelf && visibleBookRows.length ? (
          visibleBookRows.map((rowBooks, rowIndex) => (
            <ShelfRow
              key={`${shelf.id}-row-${(page - 1) * 4 + rowIndex}`}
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
          <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} aria-label="Previous page">
            <ArrowLeft size={16} />
          </button>
          <span>Page {page} of {pageCount}</span>
          <button type="button" onClick={() => setPage((p) => Math.min(pageCount, p + 1))} disabled={page === pageCount} aria-label="Next page">
            <ArrowRight size={16} />
          </button>
        </nav>
      )}

      {isAddBookOpen && (
        <div className={styles.bookModalBackdrop} role="presentation">
          <section className={styles.bookModal} role="dialog" aria-modal="true">
            <AddOrEditBook
              ownerId={currentUserId}
              actionType="add"
              BookShelfId={isAllBooks ? currentUserShelves[0]?.id : shelfId}
              onSave={saveNewBook}
              onCancel={closeAddBook}
            />
          </section>
        </div>
      )}
    </div>
  );
}