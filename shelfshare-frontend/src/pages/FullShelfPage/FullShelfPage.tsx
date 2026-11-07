//imports
import { useDispatch, useSelector } from "react-redux";
import { useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, ArrowUpDown, ChevronDown, MapPin, MoreHorizontal, Pencil, Plus, Search, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
//other components
import ShelfRow from "../../components/ShelfRow/ShelfRow.tsx";
import AddOrEditBook from "../../components/AddOrEditBook/AddOrEditBook.tsx";
import AddOrEditShelf from "../../components/AddOrEditShelf/AddOrEditShelf.tsx";
import AddEditLocation from "../../components/AddEditLocation/AddEditLocation.tsx";
//types
import type { ShelfIdBrand, UserIdBrand } from "../../types/brand.ts";
import type { RootState } from "../../Store/store.ts";
import { genreOptions } from "../../types/genres.ts";
//store
import { selectBooksFormShelf } from "../../Store/sliceBookShelf.ts";
import { selectShelfById, selectShelvesByUserId, updateShelf } from "../../Store/sliceShelf.ts";
import { getUserInfoById } from "../../Store/sliceUsers.ts";
import { selectFullLocation } from "../../Store/sliceLocation.ts";
//hooks
import useBookFilters from "../../hooks/useFilterHook.ts";
import useResponsiveShelfPages from "../../hooks/useResponsiveShelfPagesHook.ts";
import useAddBookModal from "../../hooks/useAddBookModalHook.ts";
//styles
import styles from "./FullShelfPage.module.css";

/** Displays one shelf or the current user's complete book collection. */
export default function FullShelfPage() {
  const dispatch = useDispatch();
  const { shelfId: shelfIdParam } = useParams();
  const shelfId = shelfIdParam as ShelfIdBrand;
  // The "all-books" route uses the same page while selecting all owned books.
  const isAllBooks = shelfIdParam === "all-books";
  const currentUserId = "1" as UserIdBrand;
  // Keep the menu open state independent from the selected editor dialog.
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [activeShelfDialog, setActiveShelfDialog] = useState<"edit" | "location" | null>(null);

  // Load the requested shelf, the user's shelves, and the books to display.
  const storedShelf = useSelector((state: RootState) => selectShelfById(state, shelfId));
  const currentUserShelves = useSelector((state: RootState) => selectShelvesByUserId(state, currentUserId));
  const shelfBooks = useSelector((state: RootState) =>
    selectBooksFormShelf(state, shelfId, currentUserId, isAllBooks),
  );

  // Provide a display shelf for the all-books route, which has no stored shelf record.
  const shelf = isAllBooks
    ? { id: shelfId, name: "All books", ownerId: currentUserId }
    : storedShelf;
  const shelfOwner = useSelector((state: RootState) =>
    shelf ? getUserInfoById(state.users, shelf.ownerId) : null,
  );
  // Prefer a location assigned to this shelf; otherwise show the owner's public location.
  const shelfLocation = useSelector((state: RootState) =>
    shelfOwner?.publicLocationId
      ? selectFullLocation(state, shelf?.publicLocationId ?? shelfOwner.publicLocationId, shelfOwner.id)
      : null,
  );

  // Search, sort, and refine the selected shelf's books before laying them out.
  const {
    searchTerm, setSearchTerm,
    sortBy, setSortBy,
    isDescending, setIsDescending,
    statusFilter, setStatusFilter,
    genreFilter, setGenreFilter,
    isRefineOpen, setIsRefineOpen,
    filteredBooks, clearFilters,
  } = useBookFilters(shelfBooks);

  // Measure available space to create responsive rows and paginate them.
  const { shelvesRef, page, setPage, pageCount, visibleBookRows } =
    useResponsiveShelfPages(filteredBooks);
  // The hook manages modal state and saving; the form component collects book details.
  const { isAddBookOpen, openAddBook, closeAddBook, saveNewBook } =
    useAddBookModal(currentUserId);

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
            {/* Stored shelves can be edited; the synthetic All books view cannot. */}
            {shelf && !isAllBooks && (
              <div className={styles.shelfSettings}>
                <button
                  type="button"
                  className={styles.settingsButton}
                  onClick={() => setIsSettingsOpen((open) => !open)}
                  aria-label="Shelf settings"
                  aria-expanded={isSettingsOpen}
                  aria-haspopup="menu"
                >
                  <MoreHorizontal size={18} />
                </button>
                {isSettingsOpen && (
                  <div className={styles.settingsMenu} role="menu" aria-label="Shelf settings">
                    <button type="button" role="menuitem" onClick={() => { setIsSettingsOpen(false); setActiveShelfDialog("edit"); }}>
                      <Pencil size={15} /> Edit name
                    </button>
                    <button type="button" role="menuitem" onClick={() => { setIsSettingsOpen(false); setActiveShelfDialog("location"); }}>
                      <MapPin size={15} /> Add location
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
          <p className={styles.subtext}>Every volume on this shelf</p>
          {shelf && !isAllBooks && (
            <p className={styles.shelfLocation}>
              <MapPin size={14} aria-hidden="true" />
              {shelfLocation ?? "Location kept private"}
            </p>
          )}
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

      {/* Optional filters are shown only while the Refine control is expanded. */}
      {isRefineOpen && (
        <div className={styles.refinePanel}>
          <label>
            Availability
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}>
              <option value="all">All books</option>
              <option value="free">Free</option>
              <option value="sale">For sale</option>
              <option value="display">Display only</option>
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
        {/* Distinguish an empty shelf, no filter matches, and an invalid shelf route. */}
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

      {/* Pagination is only needed when the rows span more than one page. */}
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

      {/* New books on the all-books route are assigned to the user's first shelf. */}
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
      {activeShelfDialog === "edit" && shelf && !isAllBooks && (
        <div className={styles.bookModalBackdrop} role="presentation">
          <section className={styles.bookModal} role="dialog" aria-modal="true" aria-label="Edit shelf name">
            <AddOrEditShelf
              shelf={shelf}
              onSave={(name) => {
                // Persist the renamed shelf before closing its editor.
                dispatch(updateShelf({ id: shelf.id, name }));
                setActiveShelfDialog(null);
              }}
              onCancel={() => setActiveShelfDialog(null)}
            />
          </section>
        </div>
      )}
      {activeShelfDialog === "location" && shelf && !isAllBooks && (
        <div className={styles.bookModalBackdrop} role="presentation">
          <section className={styles.bookModal} role="dialog" aria-modal="true" aria-label="Add location to shelf">
            {/* AddEditLocation assigns the selected location; close the dialog after it saves. */}
            <AddEditLocation
              actionType="select"
              whereToAdd="shelf"
              ShelfId={shelf.id}
              ownerId={currentUserId}
              onSave={() => setActiveShelfDialog(null)}
              onCancel={() => setActiveShelfDialog(null)}
            />
          </section>
        </div>
      )}
    </div>
  );
}