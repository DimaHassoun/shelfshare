import { request } from "./http.ts";
import type { LocationDto, LocationRequestDto } from "./dto.ts";
import type { Location } from "../types/location.ts";
import type { LocationIdBrand } from "../types/brand.ts";

export function toLocation(dto: LocationDto): Location {
  return {
    id: dto.id as LocationIdBrand,
    city: dto.city,
    street: dto.street,
    houseNum: dto.houseNum,
    apartmentNum: dto.apartmentNum,
  };
}

/** The request that recreates an existing location (used by the edit rollback). */
export function toLocationRequest(location: Location): LocationRequestDto {
  return {
    cityCode: location.city.code,
    street: location.street ?? undefined,
    houseNum: location.houseNum ?? undefined,
    apartmentNum: location.apartmentNum ?? undefined,
  };
}

/** GET /api/locations: the caller's own locations. */
export async function fetchLocations(signal?: AbortSignal): Promise<Location[]> {
  const list = await request<LocationDto[]>("/api/locations", { signal });
  return list.map(toLocation);
}

/** POST /api/locations: 201, 400, or 409 LOCATION_LIMIT. */
export async function postLocation(body: LocationRequestDto): Promise<Location> {
  return toLocation(await request<LocationDto>("/api/locations", { method: "POST", body }));
}

/** DELETE /api/locations/{id}: 204, or 404. The server clears the public pointer if it pointed here. */
export async function deleteLocationById(id: string): Promise<void> {
  await request<void>(`/api/locations/${encodeURIComponent(id)}`, { method: "DELETE" });
}

/** PUT /api/locations/{id}/public: 204, or 404. */
export async function putPublicLocation(id: string): Promise<void> {
  await request<void>(`/api/locations/${encodeURIComponent(id)}/public`, { method: "PUT" });
}

/** DELETE /api/locations/public: 204. */
export async function deletePublicLocation(): Promise<void> {
  await request<void>("/api/locations/public", { method: "DELETE" });
}