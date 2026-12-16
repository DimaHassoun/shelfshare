import type { CityDto } from "./dto.ts";
import { request } from "./http.ts";

/** GET /api/cities: the whole reference list (about 1,300 rows), ordered by English name. */
export function fetchCities(signal?: AbortSignal): Promise<CityDto[]> {
  return request<CityDto[]>("/api/cities", { signal });
}