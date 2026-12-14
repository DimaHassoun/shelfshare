import type { ShelfIdBrand } from "../types/brand.ts";
import type { NewBook, Book } from "../types/book.ts";
import { request, toBookListSearchParams } from "./http.ts";
import { toBook, toBookRequestDto } from "./mappers.ts";
import { BOOKS_PAGE_SIZE } from "./dto.ts";
import type {
  BookResponseDto,
  BookListQuery,
  PageDto,
} from "./dto.ts";

/** Optional query parameters for GET /api/shelves/{shelfId}/books. */
export type ShelfBooksQuery = Partial<BookListQuery>;

/** GET /api/shelves/{shelfId}/books: paged, filtered shelf contents, or 404 when the shelf is missing or not owned. */
export async function fetchShelfBooks(
  shelfId: ShelfIdBrand,
  options: ShelfBooksQuery = {},
  signal?: AbortSignal,
): Promise<{ items: Book[]; page: number; size: number; total: number; totalPages: number }> {
  const params = toBookListSearchParams({ size: BOOKS_PAGE_SIZE, ...options });

  const dto = await request<PageDto<BookResponseDto>>(
    `/api/shelves/${encodeURIComponent(shelfId)}/books?${params}`,
    { signal },
  );

  return {
    ...dto,
    items: dto.items.map(toBook),
  };
}

/** POST /api/shelves/{shelfId}/books: 201 with the created book, or 404 for a missing shelf, or 400 for invalid book data. */
export async function postBookOnShelf(
  shelfId: ShelfIdBrand,
  book: NewBook,
): Promise<Book> {
  const body = toBookRequestDto(book);

  const dto = await request<BookResponseDto>(
    `/api/shelves/${encodeURIComponent(shelfId)}/books`,
    { method: "POST", body },
  );

  return toBook(dto);
}

/** PUT /api/shelves/{shelfId}/books/{bookId}: 204 (idempotent), or 404 (foreign or missing book or shelf). */
export async function putBookOnShelf(shelfId: ShelfIdBrand, bookId: string): Promise<void> {
  await request<void>(
    `/api/shelves/${encodeURIComponent(shelfId)}/books/${encodeURIComponent(bookId)}`,
    { method: "PUT" },
  );
}

/** DELETE /api/shelves/{shelfId}/books/{bookId}: 204, 404, or 409 LAST_SHELF. */
export async function deleteBookFromShelf(shelfId: ShelfIdBrand, bookId: string): Promise<void> {
  await request<void>(
    `/api/shelves/${encodeURIComponent(shelfId)}/books/${encodeURIComponent(bookId)}`,
    { method: "DELETE" },
  );
}

/** POST /api/shelves/books/{bookId}/move: 204, 404, 409 BOOK_ALREADY_ON_SHELF or SAME_SHELF. */
export async function postMoveBook(
  bookId: string,
  fromShelfId: ShelfIdBrand,
  toShelfId: ShelfIdBrand,
): Promise<void> {
  await request<void>(
    `/api/shelves/books/${encodeURIComponent(bookId)}/move`,
    { method: "POST", body: { fromShelfId, toShelfId } },
  );
}
