//imports
import { useSelector } from "react-redux";
import { useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, MapPin, MoreHorizontal, Pencil, Plus } from "lucide-react";
import { useState } from "react";
//other components
import ShelfRow from "../../components/ShelfRow/ShelfRow.tsx";
import AddOrEditBook from "../../components/AddOrEditBook/AddOrEditBook.tsx";
import AddOrEditShelf from "../../components/AddOrEditShelf/AddOrEditShelf.tsx";
import Modal from "../../components/Modal/Modal.tsx";
import ShelfFilterBar from "./ShelfFilterBar.tsx";
//types
import type { ShelfIdBrand } from "../../types/brand.ts";
import type { RootState } from "../../Store/store.ts";
//store
import { selectBooksFormShelf } from "../../Store/sliceBookShelf.ts";
import { renameShelf, selectShelfById, selectShelvesByUserId } from "../../Store/sliceShelf.ts";
import { selectUserById } from "../../Store/sliceUsers.ts";
import { selectFullLocation } from "../../Store/sliceLocation.ts";
import { useAppDispatch, useCurrentUserId } from "../../Store/hooks.ts";
//hooks
import useBookFilters from "../../hooks/useBookFilters.ts";
import useResponsiveShelfPages from "../../hooks/useResponsiveShelfPages.ts";
import useAddBookModal from "../../hooks/useAddBookModal.ts";
import useClickOutside from "../../hooks/useClickOutside.ts";
//styles
import styles from "./FullShelfPage.module.css";
import { ALL_BOOKS_SHELF_ID } from "../../constants/shelves.ts";

/** Displays one shelf or the current user's complete book collection. */
export default function FullShelfPage() {
  const dispatch = useAppDispatch();
  const { shelfId: shelfIdParam } = useParams();
  const shelfId = shelfIdParam as ShelfIdBrand;
  // The "all-books" route uses the same page while selecting all owned books.
  const isAllBooks = shelfIdParam === ALL_BOOKS_SHELF_ID;
  const currentUserId = useCurrentUserId();
  // Keep the menu open state independent from the selected editor dialog.
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isShelfEditOpen, setIsShelfEditOpen] = useState(false);
  const settingsMenuRef = useClickOutside<HTMLDivElement>(isSettingsOpen, () => setIsSettingsOpen(false));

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
  const isOwner = shelf?.ownerId === currentUserId;
  const shelfOwner = useSelector((state: RootState) =>
    shelf ? selectUserById(state, shelf.ownerId) : null,
  );
  // A user's public profile location is shared across all of their shelves.
  const shelfLocationId = (isOwner || shelfOwner?.isOpenLibrary)
    ? shelfOwner?.publicLocationId
    : undefined;
  const shelfLocation = useSelector((state: RootState) =>
    shelfOwner && shelfLocationId
      ? selectFullLocation(state, shelfLocationId, shelfOwner.id)
      : null,
  );

  // Search, sort, and refine the selected shelf's books before laying them out.
  const { filters, setFilter, filteredBooks, clearFilters } = useBookFilters(shelfBooks);

  // Measure available space to create responsive rows and paginate them.
  const { gridRef, firstCardRef, page, setPage, pageCount, visibleBookRows, firstVisibleRowIndex } =
    useResponsiveShelfPages(filteredBooks, JSON.stringify([
      filters.searchTerm,
      filters.statusFilter,
      filters.genreFilter,
    ]));
  // The hook manages modal state and saving; the form component collects book details.
  const { isAddBookOpen, openAddBook, closeAddBook, saveBookToShelf, saveExistingBooksToShelf } =
    useAddBookModal(currentUserId);
  const emptyStateMessage = !shelf
    ? "This shelf could not be found."
    : shelfBooks.length
      ? "No books match these filters."
      : "This shelf is waiting for a book.";

  return (
    <div className={styles.libraryPage}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>The Collection</p>
          <div className={styles.titleRow}>
            <h1>{shelf?.name ?? "Shelf not found"}</h1>
            {shelf && isOwner && (
              <button type="button" className={styles.addBookButton} onClick={openAddBook}>
                <Plus size={17} /> Add a book
              </button>
            )}
            {/* Stored shelves can be edited; the synthetic All books view cannot. */}
            {shelf && isOwner && !isAllBooks && (
              <div className={styles.shelfSettings} ref={settingsMenuRef}>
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
                    <button type="button" role="menuitem" onClick={() => { setIsSettingsOpen(false); setIsShelfEditOpen(true); }}>
                      <Pencil size={15} /> Edit name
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

      <ShelfFilterBar filters={filters} setFilter={setFilter} clearFilters={clearFilters} />

      <div className={styles.shelves}>
        {/* Distinguish an empty shelf, no filter matches, and an invalid shelf route. */}
        {shelf && visibleBookRows.length ? (
          visibleBookRows.map((rowBooks, rowIndex) => (
            <ShelfRow
              key={`${shelf.id}-row-${firstVisibleRowIndex + rowIndex}`}
              books={rowBooks}
              bookshelf={shelf}
              FullVisible={true}
              gridRef={rowIndex === 0 ? gridRef : undefined}
              firstCardRef={rowIndex === 0 ? firstCardRef : undefined}
            />
          ))
        ) : (
          <div className={styles.emptyState}>
            {emptyStateMessage}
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
      {isAddBookOpen && isOwner && (
        <Modal onClose={closeAddBook} size="wide" closeOnBackdrop={false} panelClassName={styles.bookModal} ariaLabel="Add a book">
            <AddOrEditBook
              actionType="add"
              BookShelfId={isAllBooks ? currentUserShelves[0]?.id : shelfId}
              onCreateBook={saveBookToShelf}
              onSaveExistingBooks={saveExistingBooksToShelf}
              onCancel={closeAddBook}
            />
        </Modal>
      )}
      {isShelfEditOpen && shelf && isOwner && !isAllBooks && (
        <Modal onClose={() => setIsShelfEditOpen(false)} size="wide" panelClassName={styles.bookModal} ariaLabel="Edit shelf name">
            <AddOrEditShelf
              shelf={shelf}
              onSave={(name) => {
                // Persist the renamed shelf before closing its editor.
                dispatch(renameShelf({ id: shelf.id, name }));
                setIsShelfEditOpen(false);
              }}
              onCancel={() => setIsShelfEditOpen(false)}
            />
        </Modal>
      )}
    </div>
  );
}