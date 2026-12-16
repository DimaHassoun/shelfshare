import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import useIsPhone, { MAX_PHONE_ROWS } from "../../hooks/useIsPhone.ts";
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

  const isPhone = useIsPhone();
  const [page, setPage] = useState(0);
  const pageCount = isPhone ? Math.max(1, Math.ceil(shelves.length / MAX_PHONE_ROWS)) : 1;
  const currentPage = Math.min(page, pageCount - 1);
  // useMemo is required: a new array on every render would refetch forever.
  const visibleShelves = useMemo(
    () => isPhone
      ? shelves.slice(currentPage * MAX_PHONE_ROWS, (currentPage + 1) * MAX_PHONE_ROWS)
      : shelves,
    [shelves, isPhone, currentPage],
  );

  useEffect(() => {
    const controllers = visibleShelves.map((shelf) => {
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
  }, [visibleShelves]);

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
      {visibleShelves.map((shelf) => (
        <ShelfRow
          key={shelf.id}
          books={previews[shelf.id]?.books ?? []}
          bookshelf={shelf}
          FullVisible={false}
          total={previews[shelf.id]?.total}
        />
      ))}
      {pageCount > 1 && (
        <nav className={styles.pager} aria-label="Shelf pages">
          <button type="button" disabled={currentPage === 0} aria-label="Previous page"
            onClick={() => setPage(currentPage - 1)}>
            <ArrowLeft size={16} />
          </button>
          <span>Page {currentPage + 1} of {pageCount}</span>
          <button type="button" disabled={currentPage >= pageCount - 1} aria-label="Next page"
            onClick={() => setPage(currentPage + 1)}>
            <ArrowRight size={16} />
          </button>
        </nav>
      )}
    </div>
  );
}