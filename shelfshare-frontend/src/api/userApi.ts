import { request } from "./http.ts";
import type { MyUserDto, UpdateFullNameDto } from "./dto.ts";

/** PUT /api/users/me/profile/firstlastname: 200 with the updated owner view, or 400 for invalid profile data. */
export async function putUserFullName(body: UpdateFullNameDto): Promise<MyUserDto> {
     return await request<MyUserDto>("/api/users/me/profile/firstlastname", { method: "PUT", body });
}