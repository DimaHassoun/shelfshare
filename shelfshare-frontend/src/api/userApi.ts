import { request } from "./http.ts";
import type { MyUserDto, PrivacyUpdateDto, UpdateFullNameDto } from "./dto.ts";

/** PUT /api/users/me/profile/firstlastname: 200 with the updated owner view, or 400 for invalid profile data. */
export async function putUserFullName(body: UpdateFullNameDto): Promise<MyUserDto> {
     return await request<MyUserDto>("/api/users/me/profile/firstlastname", { method: "PUT", body });
}
/** PUT /api/users/me/privacy: 200 401 400*/
export async function putUserPrivacy(body: PrivacyUpdateDto): Promise<MyUserDto> {
     return await request<MyUserDto>("/api/users/me/privacy", { method: "PUT", body });
}