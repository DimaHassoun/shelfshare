import { request } from "./http.ts";
import type { PublicUserDto } from "./dto.ts";

/** GET /api/users/{username}: 200, or 404 (missing, closed library or pending deletion). */
export function fetchPublicUser(username: string, signal?: AbortSignal): Promise<PublicUserDto> {
  return request<PublicUserDto>(`/api/users/${encodeURIComponent(username)}`, { signal });
}