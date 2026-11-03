//imports
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
//types
import type { Book } from "../../types/book.ts";
import type { ShelfIdBrand, UserIdBrand } from "../../types/brand.ts";
//redux store
import { UpdateBookShelfLink } from "../../Store/sliceBookShelf.ts";
import { selectShelvesByUserId } from "../../Store/sliceShelf.ts";
//styles
import styles from "./MoveBookDialog.module.css";
import ConfirmationMessage from "../ConfirmationMessage/ConfirmationMessage.tsx";
import ToastNoteMessage from "../ToastNoteMessage/ToastNoteMessage.tsx";

// props type definition
type Props = {
  book: Book;
  currentShelfId: ShelfIdBrand;
  ownerId: UserIdBrand;
  onClose: () => void;
};

export default function MoveBookDialog({ book, currentShelfId, ownerId, onClose }: Props) {
  // Redux
  const dispatch = useDispatch();
  const shelves = useSelector((state: any) => selectShelvesByUserId(state, ownerId));
  // State to track the selected target shelf for moving the book
  const [targetShelfId, setTargetShelfId] = useState<ShelfIdBrand>(currentShelfId);
  const [isConfirmationOpen, setIsConfirmationOpen] = useState(false);
  const [message, setMessage] = useState("");

  // a check to ensure that the current user is the owner of the book before allowing them to move it
  if (book.ownerId !== ownerId) return null;

  // Function to handle moving the book to the selected shelf
  function moveBook() {
    if (targetShelfId === currentShelfId) {
      setMessage(`The book "${book.title}" is already in the selected shelf.`);
      //* later in the logic we can retun a message accordingly to frontend*/
    }
    else {
      setIsConfirmationOpen(true);
    }

  }
  // if there it a toast message display it
  if (message) {
    return (
      <ToastNoteMessage message={message} onClose={() => { setMessage(""); onClose(); }} />
    )
  }

  //if needed to confirm the move display ConfirmationMessage accordingly.
  if (isConfirmationOpen) {

    return (
      <ConfirmationMessage
        actionType="Danger"
        message={`Are you sure you want to move "${book.title}" to "${shelves.find((s) => s.id === targetShelfId)?.name}"?`}
        onConfirm={() => {
          dispatch(UpdateBookShelfLink({ bookId: book.id, oldShelfId: currentShelfId, newShelfId: targetShelfId }));
          onClose();
        }}
        onCancel={() => setIsConfirmationOpen(false)}
      />
    )
  }

  return (
    <div className={styles.backdrop} role="presentation" onMouseDown={onClose}>
      <section className={styles.dialog} role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
        <h2>Move book</h2>
        {/*shelve */}
        <p>Choose another shelf for “{book.title}”.</p>
        <label>Destination shelf<select value={targetShelfId} onChange={(event) => setTargetShelfId(event.target.value as ShelfIdBrand)}>
          {shelves.map((shelf) => <option key={shelf.id} value={shelf.id}>{shelf.name}</option>)}
        </select></label>
        
        {/*Buttons */}
        <div className={styles.actions}>
          <button type="button" onClick={onClose}>Cancel</button>
          <button type="button" onClick={moveBook} disabled={shelves.length < 2}>Move book</button>
        </div>
      </section>
    </div>
  );
}
