import { request } from "./http.ts";
import type {
  DeleteAccountRequestDto, LoginRequestDto, MyUserDto, SignupRequestDto, SignupResponseDto,
} from "./dto.ts";
/** GET /api/users/me: 200 with the owner view, or 401 when there is no session. */
export function fetchMe(signal?: AbortSignal): Promise<MyUserDto> {
  return request<MyUserDto>("/api/users/me", { signal, suppressUnauthorizedHandler: true });
}

/** POST /api/auth/login: 200 (the session cookie is set by the server), or 401 INVALID_CREDENTIALS. */
export function loginRequest(body: LoginRequestDto): Promise<MyUserDto> {
  return request<MyUserDto>("/api/auth/login", { method: "POST", body });
}

/** POST /api/auth/signup: 201, or 409 USERNAME_TAKEN / EMAIL_TAKEN / USERNAME_RESERVED, or 400. */
export function signupRequest(body: SignupRequestDto): Promise<SignupResponseDto> {
  return request<SignupResponseDto>("/api/auth/signup", { method: "POST", body });
}

/** POST /api/auth/logout: 204. */
export async function logoutRequest(): Promise<void> {
  await request<void>("/api/auth/logout", { method: "POST" });
}

/** POST /api/users/me/deletion-request: 200 (owner view, PENDING_DELETION), or 403 WRONG_PASSWORD, or 429. */
export function requestAccountDeletion(password: string): Promise<MyUserDto> {
  const body: DeleteAccountRequestDto = { password };
  return request<MyUserDto>("/api/users/me/deletion-request", { method: "POST", body });
}

/** DELETE /api/users/me/deletion-request: 200 (owner view, ACTIVE), or 409 DELETION_ALREADY_DUE. */
export function cancelAccountDeletion(): Promise<MyUserDto> {
  return request<MyUserDto>("/api/users/me/deletion-request", { method: "DELETE" });
}