import { request } from "./http.ts";
import type { PageDto, ShelfSummaryDto } from "./dto.ts";
import { toShelfSummary } from "./mappers.ts";
import type { ShelfSummary } from "../types/shelfSummary.ts";

const PAGE_SIZE = 50;   // backend maximum
const MAX_PAGE = 200;   // backend rejects page * size > 10,000

/** Loads every page of the caller's shelves (the sidebar needs all of them). */
export async function fetchOwnShelves(signal?: AbortSignal): Promise<ShelfSummary[]> {
  const result: ShelfSummary[] = [];
  for (let page = 0; page <= MAX_PAGE; page++) {
    const dto = await request<PageDto<ShelfSummaryDto>>(
      `/api/shelves?page=${page}&size=${PAGE_SIZE}`, { signal });
    result.push(...dto.items.map(toShelfSummary));
    if (page + 1 >= dto.totalPages) break;
  }
  return result;
}