import { request } from "./http.ts";
import type { AppConfigDto, DemoCredentialsDto } from "./dto.ts";

/** GET /api/config: public. */
export const fetchConfig = (signal?: AbortSignal) => request<AppConfigDto>("/api/config", { signal });

/** POST /api/demo/accounts: 201, or 409 DEMO_FULL, or 429. Exists only in demo mode. */
export const createDemoAccount = () => request<DemoCredentialsDto>("/api/demo/accounts", { method: "POST" });