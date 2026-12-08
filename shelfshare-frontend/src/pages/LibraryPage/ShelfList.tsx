import type { UserIdBrand } from "../../types/brand.ts";
import ShelfRow from "../../components/ShelfRow/ShelfRow.tsx";
import { useAppSelector } from "../../Store/hooks.ts";
import { selectShelvesWithBooksByUserId } from "../../Store/sliceBookShelf.ts";
import styles from "./ComponentLibraryPage.module.css";

type Props = {
  userId: UserIdBrand;
  isOwner?: boolean;
  isOpenLip?: boolean;
};

export default function ShelfList({ userId, isOwner = false, isOpenLip }: Props) {
  const shelves = useAppSelector((state) => selectShelvesWithBooksByUserId(state, userId));

  return (
    <div className={styles.personalShelves}>
      {shelves.length === 0 && (
        <div className={styles.libraryEmpty}>
          <h2>
            {!isOwner && !isOpenLip
              ? "Privacy mode on"
              : !isOwner && isOpenLip
                ? "Empty library"
                : "Build your first shelf"}
          </h2>
          <p>
            {!isOwner && !isOpenLip
              ? "This reader has no publicly shared library yet."
              : !isOwner && isOpenLip
                ? "No shelves shared yet."
                : "Create a shelf, then add a photo of a real book you're ready to share."}
          </p>
        </div>
      )}
      {isOpenLip && (shelves.map(({ shelf, Books }) => (
        <ShelfRow key={shelf.id} books={Books} bookshelf={shelf} FullVisible={false} />
      )))}

    </div>
  );
}
