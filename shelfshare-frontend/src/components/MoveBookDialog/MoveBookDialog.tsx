import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { Book } from "../../types/book.ts";
import type { ShelfIdBrand, UserIdBrand } from "../../types/brand.ts";
import { UpdateBookShelfLink } from "../../Store/sliceBookShelf.ts";
import { selectShelvesByUserId } from "../../Store/sliceShelf.ts";
import styles from "./MoveBookDialog.module.css";

type Props = {
  book: Book;
  currentShelfId: ShelfIdBrand;
  ownerId: UserIdBrand;
  onClose: () => void;
};

export default function MoveBookDialog({ book, currentShelfId, ownerId, onClose }: Props) {
  const dispatch = useDispatch();
  const shelves = useSelector((state: any) => selectShelvesByUserId(state, ownerId));
  const [targetShelfId, setTargetShelfId] = useState<ShelfIdBrand>(currentShelfId);

  if (book.ownerId !== ownerId) return null;

  function moveBook() {
    if (targetShelfId === currentShelfId) {
      onClose();
      return;
    }
    dispatch(UpdateBookShelfLink({ bookId: book.id, oldShelfId: currentShelfId, newShelfId: targetShelfId }));
    onClose();
  }

  return (
    <div className={styles.backdrop} role="presentation" onMouseDown={onClose}>
      <section className={styles.dialog} role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
        <h2>Move book</h2>
        <p>Choose another shelf for “{book.title}”.</p>
        <label>Destination shelf<select value={targetShelfId} onChange={(event) => setTargetShelfId(event.target.value as ShelfIdBrand)}>
          {shelves.map((shelf) => <option key={shelf.id} value={shelf.id}>{shelf.name}</option>)}
        </select></label>
        <div className={styles.actions}>
          <button type="button" onClick={onClose}>Cancel</button>
          <button type="button" onClick={moveBook} disabled={shelves.length < 2}>Move book</button>
        </div>
      </section>
    </div>
  );
}
