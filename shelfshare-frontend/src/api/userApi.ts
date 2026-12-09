import { request } from "./http.ts";
import type { MyUserDto, UpdateFullNameDto } from "./dto.ts";

/** PUT /api/shelves/{id}: 200, or 404, or 409 */
export async function putUserFullName(body: UpdateFullNameDto): Promise<MyUserDto> {
     return await request<MyUserDto>("/api/users/me/profile/firstlastname", { method: "PUT", body });
}