import { BOOKS_PAGE_SIZE, MAX_BOOKS_OFFSET, type BookListQuery, type GenreDto } from "../api/dto.ts";
import { toGenreDto } from "../api/mappers.ts";
import { genreOptions } from "../types/genres.ts";
import type { Book } from "../types/book.ts";

/** Highest page index the server accepts for the fixed page size (page * size <= 10,000). */
export const MAX_PAGE_INDEX = Math.floor(MAX_BOOKS_OFFSET / BOOKS_PAGE_SIZE);

export type ParsedBookListQuery = BookListQuery & {
  statusUi: "all" | Book["status"];
  genreUi: string;
};

/**
 * Turns URL parameters into a safe API query. Every value is whitelisted or clamped,
 * so nothing from the URL reaches the server unchecked (SEC-22).
 */
export function parseBookListQuery(params: URLSearchParams): ParsedBookListQuery {
  const sort = (["TITLE", "AUTHOR", "ADDED"] as const).find((value) => value === params.get("sort")) ?? "ADDED";
  const direction = params.get("direction") === "ASC" ? "ASC" : "DESC";

  const parsedPage = Number.parseInt(params.get("page") ?? "0", 10);
  const page = Number.isFinite(parsedPage) ? Math.min(Math.max(0, parsedPage), MAX_PAGE_INDEX) : 0;

  const statusParam = params.get("status");
  const statusUi = statusParam === "display" || statusParam === "sale" || statusParam === "free"
    ? statusParam
    : "all";
  const status = statusParam === "display" ? "DISPLAY"
    : statusParam === "sale" ? "FOR_SALE"
      : statusParam === "free" ? "GIVEAWAY"
        : undefined;

  const genreUi = genreOptions.find((genre) => genre.toLowerCase() === params.get("genre")?.toLowerCase()) ?? "all";
  let genre: GenreDto | undefined;
  if (genreUi !== "all") {
    try { genre = toGenreDto(genreUi); } catch { genre = undefined; }
  }

  const rawQ = params.get("q")?.trim() ?? "";
  const q = rawQ.length >= 2 ? rawQ.slice(0, 50) : undefined;

  return { page, size: BOOKS_PAGE_SIZE, sort, direction, status, genre, q, statusUi, genreUi };
}