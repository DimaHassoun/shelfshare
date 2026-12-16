import { request } from "./http.ts";
import type { PageDto, ShelfDto, ShelfRequestDto, ShelfSummaryDto } from "./dto.ts";
import { toShelf, toShelfSummary } from "./mappers.ts";
import type { ShelfSummary } from "../types/shelfSummary.ts";
import type { Shelf } from "../types/shelf.ts";

const PAGE_SIZE = 50;   // backend maximum
const MAX_PAGE = 200;   // backend rejects page * size > 10,000

/** Loads every page of a shelf-summary list (up to 200 pages). */
async function fetchAllSummaries(path: string, signal?: AbortSignal): Promise<ShelfSummary[]> {
  const result: ShelfSummary[] = [];
  for (let page = 0; page <= MAX_PAGE; page++) {
    const dto = await request<PageDto<ShelfSummaryDto>>(`${path}?page=${page}&size=${PAGE_SIZE}`, { signal });
    result.push(...dto.items.map(toShelfSummary));
    if (page + 1 >= dto.totalPages) break;
  }
  return result;
}

/** GET /api/shelves: the caller's own shelves. */
export const fetchOwnShelves = (signal?: AbortSignal) => fetchAllSummaries("/api/shelves", signal);

/** GET /api/users/{username}/shelves: 404 when the user is missing, closed or pending deletion. */
export const fetchShelvesOfUser = (username: string, signal?: AbortSignal) =>
  fetchAllSummaries(`/api/users/${encodeURIComponent(username)}/shelves`, signal);

/** GET /api/shelves/{id}: one visible shelf (own, or of an open library), else 404. */
export async function fetchShelf(id: string, signal?: AbortSignal): Promise<Shelf> {
  return toShelf(await request<ShelfDto>(`/api/shelves/${encodeURIComponent(id)}`, { signal }));
}

/** DELETE /api/shelves/{id}: 204, or 404 (missing), or 409 SHELF_NOT_EMPTY. */
export async function deleteShelfById(id: string): Promise<void> {
  await request<void>(`/api/shelves/${encodeURIComponent(id)}`, { method: "DELETE" });
}

/** PUT /api/shelves/{id}: 200, or 404, or 409 SHELF_NAME_TAKEN. */
export async function putShelfName(id: string, name: string): Promise<Shelf> {
  const body: ShelfRequestDto = { name };
  const dto = await request<ShelfDto>(`/api/shelves/${encodeURIComponent(id)}`, { method: "PUT", body });
  return toShelf(dto);
}

/** POST /api/shelves (no trailing slash): 201, or 409 SHELF_NAME_TAKEN. */
export async function postShelf(name: string): Promise<Shelf> {
  const body: ShelfRequestDto = { name };
  const dto = await request<ShelfDto>("/api/shelves", { method: "POST", body });
  return toShelf(dto);
}