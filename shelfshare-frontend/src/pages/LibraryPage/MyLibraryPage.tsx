import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector, useCurrentUserId } from "../../Store/hooks.ts";
import { selectUserById } from "../../Store/sliceUsers.ts";
import { selectBookCountByUserID } from "../../Store/sliceBook.ts";
import { createShelf } from "../../Store/sliceShelf.ts";
import AddOrEditBook from "../../components/AddOrEditBook/AddOrEditBook.tsx";
import AddOrEditShelf from "../../components/AddOrEditShelf/AddOrEditShelf.tsx";
import Modal from "../../components/Modal/Modal.tsx";
import useAddBookModal from "../../hooks/useAddBookModal.ts";
import MyLibraryHeader from "./MyLibraryHeader.tsx";
import ShelfList from "./ShelfList.tsx";
import styles from "./ComponentLibraryPage.module.css";

export default function MyLibraryPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const userId = useCurrentUserId();
  const currentUser = useAppSelector((state) => selectUserById(state, userId));
  const bookCount = useAppSelector((state) => selectBookCountByUserID(state, userId));
  const [isAddingShelf, setIsAddingShelf] = useState(false);
  const { isAddBookOpen, openAddBook, closeAddBook, saveBookToShelf, saveExistingBooksToShelf } =
    useAddBookModal(userId);

  function saveNewShelf(name: string) {
    dispatch(createShelf({ name, ownerId: userId }));
    setIsAddingShelf(false);
  }

  return (
    <div className={styles.libraryPage}>
      <MyLibraryHeader
        userName={currentUser?.Fname ?? "Reader"}
        bio={currentUser?.bio ?? "No bio available."}
        bookCount={bookCount}
        image={currentUser?.image}
        onAddBook={openAddBook}
        onViewProfile={() => navigate(`/profile/${encodeURIComponent(currentUser?.username ?? "")}`)}
        onCreateShelf={() => setIsAddingShelf(true)}
      />

      <ShelfList userId={userId} isOwner />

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
