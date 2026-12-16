import { useEffect, useState } from "react";
import ShelfRow from "../../components/ShelfRow/ShelfRow.tsx";
import { fetchShelfBooks } from "../../api/booksShelfApi.ts";
import type { Book } from "../../types/book.ts";
import type { ShelfSummary } from "../../types/shelfSummary.ts";
import styles from "./ComponentLibraryPage.module.css";

type Props = {
  shelves: ShelfSummary[];
  /** True only once the shelf list has been answered by the server. */
  isLoaded: boolean;
  isOwner?: boolean;
};

const PREVIEW_FETCH_SIZE = 50;

export default function ShelfList({ shelves, isLoaded, isOwner = false }: Props) {
  const [previews, setPreviews] = useState<Record<string, { books: Book[]; total: number }>>({});
  const hasNoShelves = isLoaded && shelves.length === 0;

  useEffect(() => {
    const controllers = shelves.map((shelf) => {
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
  }, [shelves]);

  return (
    <div className={styles.personalShelves}>
      {hasNoShelves && (
        <div className={styles.libraryEmpty}>
          <h2>{isOwner ? "Build your first shelf" : "No shelves shared yet"}</h2>
          <p>
            {isOwner
              ? "Create a shelf, then add a photo of a real book you're ready to share."
              : "This reader has not put any shelf on display yet."}
          </p>
        </div>
      )}
      {shelves.map((shelf) => (
        <ShelfRow
          key={shelf.id}
          books={previews[shelf.id]?.books ?? []}
          bookshelf={shelf}
          FullVisible={false}
          total={previews[shelf.id]?.total}
        />
      ))}
    </div>
  );
}