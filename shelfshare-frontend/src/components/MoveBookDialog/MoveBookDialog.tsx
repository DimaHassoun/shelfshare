//imports
import { useState } from "react";
import { useAppDispatch, useAppSelector, useCurrentUserId } from "../../Store/hooks.ts";
//types
import type { Book } from "../../types/book.ts";
import type { ShelfIdBrand } from "../../types/brand.ts";
//redux store
import { moveBook as moveBookThunk, selectShelfIdsByBookId } from "../../Store/sliceBookShelf.ts";
import { selectShelvesByUserId } from "../../Store/sliceShelf.ts";
//styles
import styles from "./MoveBookDialog.module.css";
import Modal from "../Modal/Modal.tsx";
import { notifyToast } from "../../utils/toastEvents.ts";

// props type definition
type Props = {
  book: Book;
  currentShelfId: ShelfIdBrand;
  onClose: () => void;
};

export default function MoveBookDialog({ book, currentShelfId, onClose }: Props) {
  const ownerId = useCurrentUserId();
  // Redux
  const dispatch = useAppDispatch();
  const shelves = useAppSelector((state) => selectShelvesByUserId(state, ownerId));
  const bookShelfIds = useAppSelector((state) => selectShelfIdsByBookId(state, book.id));
  // Only shelves that do not already hold the book (the backend answers 409 for those).
  const destinations = shelves.filter((shelf) => !bookShelfIds.includes(shelf.id));
  // State to track the selected target shelf for moving the book
  const [targetShelfId, setTargetShelfId] = useState<ShelfIdBrand | "">(destinations[0]?.id ?? "");

  // a check to ensure that the current user is the owner of the book before allowing them to move it
  if (book.ownerId !== ownerId) return null;

  // Function to handle moving the book to the selected shelf
  function moveBook() {
    if (targetShelfId === "") return;
    dispatch(moveBookThunk({ bookId: book.id, oldShelfId: currentShelfId, newShelfId: targetShelfId }));
    notifyToast(`Moved "${book.title}" to "${shelves.find((s) => s.id === targetShelfId)?.name}".`);
    onClose();
  }

  // Use the shared dialog shell so the move form gets consistent focus and dismissal behavior.
  return (
    <Modal onClose={onClose} size="compact" panelClassName={styles.dialog} ariaLabelledBy="move-book-title">
        <h2 id="move-book-title">Move book</h2>
        {destinations.length === 0 ? (
          <p>“{book.title}” is already on all of your shelves.</p>
        ) : (
          <>
            <p>Choose another shelf for “{book.title}”.</p>
            <label>Destination shelf<select value={targetShelfId} onChange={(event) => setTargetShelfId(event.target.value as ShelfIdBrand)}>
              {destinations.map((shelf) => <option key={shelf.id} value={shelf.id}>{shelf.name}</option>)}
            </select></label>
          </>
        )}

        {/*Buttons */}
        <div className={styles.actions}>
          <button type="button" onClick={onClose}>Cancel</button>
          <button type="button" onClick={moveBook} disabled={destinations.length === 0 || targetShelfId === ""}>Move book</button>
        </div>
    </Modal>
  );
}