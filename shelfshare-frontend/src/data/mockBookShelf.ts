/**Created By Dima H App BookShelf*/

import type { BookIdBrand, ShelfIdBrand } from "../types/brand";
import type { shelfBookLink } from "../types/shelfBookLink";

export const mockBookShelf: shelfBookLink[] = [
    // shelf-1: books that are intentionally shared across more than one shelf
    { shelfId: "shelf-1" as ShelfIdBrand, bookId: "b1" as BookIdBrand },
    { shelfId: "shelf-1" as ShelfIdBrand, bookId: "b2" as BookIdBrand },
    { shelfId: "shelf-1" as ShelfIdBrand, bookId: "b3" as BookIdBrand },
    { shelfId: "shelf-1" as ShelfIdBrand, bookId: "b4" as BookIdBrand },
    { shelfId: "shelf-1" as ShelfIdBrand, bookId: "b7" as BookIdBrand },
    { shelfId: "shelf-1" as ShelfIdBrand, bookId: "b8" as BookIdBrand },
    { shelfId: "shelf-1" as ShelfIdBrand, bookId: "b12" as BookIdBrand },

    // shelf-2: same books show up here too to reflect the many-to-many relationship
    { shelfId: "shelf-2" as ShelfIdBrand, bookId: "b1" as BookIdBrand },
    { shelfId: "shelf-2" as ShelfIdBrand, bookId: "b3" as BookIdBrand },
    { shelfId: "shelf-2" as ShelfIdBrand, bookId: "b4" as BookIdBrand },
    { shelfId: "shelf-2" as ShelfIdBrand, bookId: "b8" as BookIdBrand },
    { shelfId: "shelf-2" as ShelfIdBrand, bookId: "b7" as BookIdBrand },
    { shelfId: "shelf-2" as ShelfIdBrand, bookId: "b15" as BookIdBrand },
    { shelfId: "shelf-2" as ShelfIdBrand, bookId: "b12" as BookIdBrand },

    // shelf-3: books for another owner, with a few shared titles as well
    { shelfId: "shelf-3" as ShelfIdBrand, bookId: "b5" as BookIdBrand },
    { shelfId: "shelf-3" as ShelfIdBrand, bookId: "b6" as BookIdBrand },
    { shelfId: "shelf-3" as ShelfIdBrand, bookId: "b9" as BookIdBrand },
    { shelfId: "shelf-3" as ShelfIdBrand, bookId: "b10" as BookIdBrand },
    { shelfId: "shelf-3" as ShelfIdBrand, bookId: "b11" as BookIdBrand },
];