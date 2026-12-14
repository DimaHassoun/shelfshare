import type { UserIdBrand } from "../../types/brand.ts";
import ShelfRow from "../../components/ShelfRow/ShelfRow.tsx";
import { useAppSelector } from "../../Store/hooks.ts";
import { selectShelvesWithBooksByUserId } from "../../Store/sliceBookShelf.ts";
import styles from "./ComponentLibraryPage.module.css";
import { useEffect, useState } from "react";
import { fetchShelfBooks } from "../../api/booksShelfApi.ts";
import { selectOwnShelves } from "../../Store/sliceOwnShelves.ts";
import type { Book } from "../../types/book.ts";

type Props = {
  userId: UserIdBrand;
  isOwner?: boolean;
  isOpenLip?: boolean;
};

const PREVIEW_FETCH_SIZE = 50;

export default function ShelfList({ userId, isOwner = false, isOpenLip }: Props) {
  const shelves = useAppSelector((state) => selectShelvesWithBooksByUserId(state, userId));
  const [previews, setPreviews] = useState<Record<string, { books: Book[]; total: number }>>({});
  const { items: ownShelfSummaries, status: ownShelvesStatus } = useAppSelector(selectOwnShelves);
  const hasNoShelves = isOwner
    ? ownShelvesStatus === "succeeded" && ownShelfSummaries.length === 0
    : shelves.length === 0;
  useEffect(() => {
    if (!isOwner) return;
    const controllers = ownShelfSummaries.map((shelf) => {
      const controller = new AbortController();
      void fetchShelfBooks(shelf.id, {
        page: 0,
        size: PREVIEW_FETCH_SIZE,
        sort: "ADDED",
        direction: "DESC",
      }, controller.signal).then((page) => {
        setPreviews((current) => ({
          ...current,
          [shelf.id]: { books: page.items, total: page.total },
        }));
      }).catch(() => undefined);
      return controller;
    });
    return () => controllers.forEach((controller) => controller.abort());
  }, [isOwner, ownShelfSummaries]);

  return (
    <div className={styles.personalShelves}>
      {hasNoShelves && (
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
      {isOwner && ownShelfSummaries.map((shelf) => (
        <ShelfRow
          key={shelf.id}
          books={previews[shelf.id]?.books ?? []}
          bookshelf={shelf}
          FullVisible={false}
          total={previews[shelf.id]?.total}
        />
      ))}
      {isOpenLip && (shelves.map(({ shelf, Books }) => (
        <ShelfRow key={shelf.id} books={Books} bookshelf={shelf} FullVisible={false} />
      )))}

    </div>
  );
}
