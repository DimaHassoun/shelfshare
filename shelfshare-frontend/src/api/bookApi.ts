import type { Book } from "../types/book.ts";
import type {
  BookResponseDto,
  BookListQuery,
  PageDto,
} from "./dto.ts";
import { BOOKS_PAGE_SIZE } from "./dto.ts";
import { request, toBookListSearchParams } from "./http.ts";
import { toBook, toBookRequestDto } from "./mappers.ts";
import type { NewBook } from "../types/book.ts";

/** GET /api/books/{id}: 200, or 404 (missing, or the owner's library is closed). */
export async function fetchBook(bookId: string, signal?: AbortSignal): Promise<Book> {
  const dto = await request<BookResponseDto>(`/api/books/${encodeURIComponent(bookId)}`, { signal });
  return toBook(dto);
}

/** Optional query parameters for GET /api/books/mine. */
export type BooksQuery = Partial<BookListQuery>;

/** GET /api/books/mine: paged, filtered, and owned by the current user. */
export async function fetchOwnerBooks(
  options: BooksQuery = {},
  signal?: AbortSignal,
): Promise<{ items: Book[]; page: number; size: number; total: number; totalPages: number }> {
  const params = toBookListSearchParams({ size: BOOKS_PAGE_SIZE, ...options });

  const dto = await request<PageDto<BookResponseDto>>(
    `/api/books/mine?${params.toString()}`,
    { signal },
  );

  return {
    ...dto,
    items: dto.items.map(toBook),
  };
}

/** GET /api/books/mine: returns only the first page; the page total is the caller's owner-book count. */
export async function fetchOwnerBookCount(signal?: AbortSignal): Promise<number> {
  const page = await fetchOwnerBooks({ page: 0, size: 1 }, signal);
  return page.total;
}

/** PUT /api/books/{id}: 200 with the updated book, 404 (foreign or missing), 400 (invalid data). */
export async function putBook(bookId: string, book: NewBook): Promise<Book> {
  const dto = await request<BookResponseDto>(
    `/api/books/${encodeURIComponent(bookId)}`,
    { method: "PUT", body: toBookRequestDto(book) },
  );
  return toBook(dto);
}

/** DELETE /api/books/{id}: 204, or 404 (foreign or missing). Cascades to the shelf links. */
export async function deleteBookById(bookId: string): Promise<void> {
  await request<void>(`/api/books/${encodeURIComponent(bookId)}`, { method: "DELETE" });
}