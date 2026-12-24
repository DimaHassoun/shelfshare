//imports
import { useState } from "react";
import { useAppDispatch, useAppSelector, useIsOwnBook } from "../../Store/hooks.ts";
//types
import type { Book } from "../../types/book.ts";
import type { ShelfIdBrand } from "../../types/brand.ts";
//redux store
import { moveBook } from "../../Store/bookActions.ts";
import { selectOwnShelves } from "../../Store/sliceOwnShelves.ts";
//utils
import { getUiErrorMessage } from "../../api/http.ts";
import { notifyToast } from "../../utils/toastEvents.ts";
import { focusAfterRemoval } from "../../utils/focusAfterRemoval.ts";
//styles
import styles from "./MoveBookDialog.module.css";
import Modal from "../Modal/Modal.tsx";

// props type definition
type Props = {
  book: Book;
  currentShelfId: ShelfIdBrand;
  onClose: () => void;
};

export default function MoveBookDialog({ book, currentShelfId, onClose }: Props) {
  const isOwnBook = useIsOwnBook(book);
  const dispatch = useAppDispatch();
  const { items: ownShelves } = useAppSelector(selectOwnShelves);
  // Every other shelf. The server refuses (409) a shelf that already holds the book.
  const destinations = ownShelves.filter((shelf) => shelf.id !== currentShelfId);

  const [targetShelfId, setTargetShelfId] = useState<ShelfIdBrand | "">(destinations[0]?.id ?? "");
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");

  // Backstop only: the card shows the move button to the owner.
  if (!isOwnBook) return null;

  async function handleMove() {
    if (targetShelfId === "" || isBusy) return;
    const target = destinations.find((shelf) => shelf.id === targetShelfId);
    setIsBusy(true);
    setError("");
    try {
      await dispatch(moveBook({ bookId: book.id, fromShelfId: currentShelfId, toShelfId: targetShelfId })).unwrap();
      notifyToast(`Moved "${book.title}" to "${target?.name ?? "the shelf"}".`);
      onClose();
      focusAfterRemoval("#main-content h1");
    } catch (moveError) {
      // For example 409 BOOK_ALREADY_ON_SHELF: shown inline, the dialog stays open.
      setError(getUiErrorMessage(moveError));
      setIsBusy(false);
    }
  }

  return (
    <Modal onClose={onClose} size="compact" panelClassName={styles.dialog} ariaLabelledBy="move-book-title">
      <h2 id="move-book-title">Move book</h2>
      {destinations.length === 0 ? (
        <p>You have no other shelf to move “{book.title}” to.</p>
      ) : (
        <>
          <p>Choose another shelf for “{book.title}”.</p>
          <label>Destination shelf
            <select
              value={targetShelfId}
              disabled={isBusy}
              onChange={(event) => { setTargetShelfId(event.target.value as ShelfIdBrand); setError(""); }}
            >
              {destinations.map((shelf) => <option key={shelf.id} value={shelf.id}>{shelf.name}</option>)}
            </select>
          </label>
        </>
      )}

      {error && <p className={styles.formError} role="alert">{error}</p>}

      <div className={styles.actions}>
        <button type="button" onClick={onClose} disabled={isBusy}>Cancel</button>
        <button type="button" onClick={handleMove} disabled={destinations.length === 0 || targetShelfId === "" || isBusy} aria-busy={isBusy}>
          {isBusy ? "Moving…" : "Move book"}
        </button>
      </div>
    </Modal>
  );
}