import type { UserIdBrand } from "../../types/brand.ts";
import ShelfRow from "../../components/ShelfRow/ShelfRow.tsx";
import { useAppSelector } from "../../Store/hooks.ts";
import { selectShelvesWithBooksByUserId } from "../../Store/sliceBookShelf.ts";
import styles from "./ComponentLibraryPage.module.css";

type Props = {
  userId: UserIdBrand;
  isOwner?: boolean;
};

export default function ShelfList({ userId, isOwner = false }: Props) {
  const shelves = useAppSelector((state) => selectShelvesWithBooksByUserId(state, userId));

  return (
    <div className={styles.personalShelves}>
      {shelves.map(({ shelf, Books }) => (
        <ShelfRow key={shelf.id} books={Books} bookshelf={shelf} FullVisible={false} />
      ))}
      {shelves.length === 0 && (
        <div className={styles.libraryEmpty}>
          <h2>{isOwner ? "Build your first shelf" : "No shelves yet"}</h2>
          <p>
            {isOwner
              ? "Create a shelf, then add a photo of a real book you're ready to share."
              : "This reader has not created a shelf yet."}
          </p>
        </div>
      )}
    </div>
  );
}
