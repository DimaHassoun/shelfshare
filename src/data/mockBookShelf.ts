import type { bookShelf } from "../types/bookShelf";

export const mockBookShelf: bookShelf[] = [
    // shelf-1: books that are intentionally shared across more than one shelf
    { shelfId: "shelf-1", bookId: "b1" },
    { shelfId: "shelf-1", bookId: "b2" },
    { shelfId: "shelf-1", bookId: "b3" },
    { shelfId: "shelf-1", bookId: "b4" },
    { shelfId: "shelf-1", bookId: "b7" },
    { shelfId: "shelf-1", bookId: "b8" },
    { shelfId: "shelf-1", bookId: "b12" },

    // shelf-2: same books show up here too to reflect the many-to-many relationship
    { shelfId: "shelf-2", bookId: "b1" },
    { shelfId: "shelf-2", bookId: "b3" },
    { shelfId: "shelf-2", bookId: "b4" },
    { shelfId: "shelf-2", bookId: "b8" },
    { shelfId: "shelf-2", bookId: "b9" },
    { shelfId: "shelf-2", bookId: "b10" },
    { shelfId: "shelf-2", bookId: "b11" },

    // shelf-3: books for another owner, with a few shared titles as well
    { shelfId: "shelf-3", bookId: "b5" },
    { shelfId: "shelf-3", bookId: "b6" },
    { shelfId: "shelf-3", bookId: "b9" },
    { shelfId: "shelf-3", bookId: "b10" },
    { shelfId: "shelf-3", bookId: "b11" },
    { shelfId: "shelf-3", bookId: "b12" },
    { shelfId: "shelf-3", bookId: "b7" },
];