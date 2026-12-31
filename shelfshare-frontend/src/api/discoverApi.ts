import { request, toBookListSearchParams } from "./http.ts";
import { toBook } from "./mappers.ts";
import { DISCOVER_BOOKS_PAGE_SIZE } from "./dto.ts";
import type { BookListQuery, BookResponseDto, PageDto, UserCardDto, UserSortDto } from "./dto.ts";
import type { Book } from "../types/book.ts";
import { toSearchTerm } from "../utils/searchTerm.ts";

export type DiscoverQuery = { page: number; size: number; sort: UserSortDto; cityCode?: number; q?: string };

/** GET /api/users: open libraries of other users, paged. The caller is never in the list. */
export function fetchDiscoverPage(query: DiscoverQuery, signal?: AbortSignal): Promise<PageDto<UserCardDto>> {
  const params = new URLSearchParams({
    page: String(query.page),
    size: String(query.size),
    sort: query.sort,
  });
  if (query.cityCode !== undefined) params.set("cityCode", String(query.cityCode));
  const q = toSearchTerm(query.q);
  if (q) params.set("q", q);
  return request<PageDto<UserCardDto>>(`/api/users?${params}`, { signal });
}

export type DiscoverBooksQuery = Partial<BookListQuery> & { cityCode?: number };

/**
 * GET /api/books: books of OTHER users with open libraries, newest first by default.
 * Same filters as a shelf (status, genre, q) plus cityCode (the owner's public city).
 */
export async function fetchDiscoverBooks(
  query: DiscoverBooksQuery,
  signal?: AbortSignal,
): Promise<{ items: Book[]; page: number; size: number; total: number; totalPages: number }> {
  const { cityCode, ...rest } = query;
  const params = toBookListSearchParams({ size: DISCOVER_BOOKS_PAGE_SIZE, sort: "ADDED", direction: "DESC", ...rest });
  if (cityCode !== undefined) params.set("cityCode", String(cityCode));
  const dto = await request<PageDto<BookResponseDto>>(`/api/books?${params}`, { signal });
  return { ...dto, items: dto.items.map(toBook) };
}