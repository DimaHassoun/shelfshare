import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppSelector } from "../../Store/hooks.ts";
import { selectOwnerBookCount } from "../../Store/sliceOwnerBooks.ts";
import AddOrEditBook from "../../components/AddOrEditBook/AddOrEditBook.tsx";
import AddOrEditShelf from "../../components/AddOrEditShelf/AddOrEditShelf.tsx";
import Modal from "../../components/Modal/Modal.tsx";
import useAddBookModal from "../../hooks/useAddBookModal.ts";
import useCreateShelf from "../../hooks/useCreateShelf.ts";
import MyLibraryHeader from "./MyLibraryHeader.tsx";
import ShelfList from "./ShelfList.tsx";
import styles from "./ComponentLibraryPage.module.css";
import { selectAuthUser } from "../../Store/sliceAuth.ts";
import { DEFAULT_PROFILE_IMAGE } from "../../constants/images.ts";
import { selectOwnShelves } from "../../Store/sliceOwnShelves.ts";

export default function MyLibraryPage() {
  const navigate = useNavigate();
  // Loaded by the Sidebar (always mounted in the layout); the real server count.
  const bookCount = useAppSelector(selectOwnerBookCount) ?? 0;
  const [isAddingShelf, setIsAddingShelf] = useState(false);
  const { isAddBookOpen, openAddBook, closeAddBook, saveBookToShelf, saveExistingBooksToShelf } =
    useAddBookModal();
  const authUser = useAppSelector(selectAuthUser);
  const { items: ownShelves, status: ownShelvesStatus } = useAppSelector(selectOwnShelves);
  // Creates the shelf on the server and closes the form only after success.
  const saveNewShelf = useCreateShelf(() => setIsAddingShelf(false));

  return (
    <div className={styles.libraryPage}>
      <MyLibraryHeader
        userName={authUser?.firstName ?? "Reader"}
        bio={authUser?.bio ?? "No bio available."}
        bookCount={bookCount}
        image={DEFAULT_PROFILE_IMAGE}
        onAddBook={openAddBook}
        onViewProfile={() => navigate(`/users/${encodeURIComponent(authUser?.username ?? "")}/profile`)}
        onCreateShelf={() => setIsAddingShelf(true)}
      />

      <ShelfList shelves={ownShelves} isLoaded={ownShelvesStatus === "succeeded"} isOwner />

      {isAddBookOpen && (
        <Modal onClose={closeAddBook} size="wide" closeOnBackdrop={false} panelClassName={styles.bookModal} ariaLabel="Add a book">
          <AddOrEditBook
            actionType="add"
            onCreateBook={saveBookToShelf}
            onSaveExistingBooks={saveExistingBooksToShelf}
            onCancel={closeAddBook}
          />
        </Modal>
      )}

      {isAddingShelf && (
        <Modal onClose={() => setIsAddingShelf(false)} size="wide" panelClassName={styles.bookModal} ariaLabel="Create a shelf">
          <AddOrEditShelf onSave={saveNewShelf} onCancel={() => setIsAddingShelf(false)} />
        </Modal>
      )}
    </div>
  );
}