import { toSearchTerm } from "../utils/searchTerm.ts";
import { BOOKS_PAGE_SIZE, type BookListQuery } from "./dto.ts";

export type ApiErrorKind =
    | "validation" | "unauthorized" | "forbidden" | "notFound" | "conflict"
    | "rateLimited" | "busy" | "network" | "server";

/** Carries no server text on purpose (SEC-32): the UI shows messages written here. */
export class ApiError extends Error {
    readonly kind: ApiErrorKind;
    readonly status: number;
    readonly retryAfterSeconds?: number;
    readonly fieldErrors?: Record<string, string>;
    /** Stable machine-readable code of a 401, 403, 409 or 429 response (for example SHELF_NAME_TAKEN). */
    readonly code?: string;

    constructor(
        kind: ApiErrorKind,
        status: number,
        retryAfterSeconds?: number,
        fieldErrors?: Record<string, string>,
        code?: string,
    ) {
        super(kind);

        this.name = "ApiError";
        this.kind = kind;
        this.status = status;
        this.retryAfterSeconds = retryAfterSeconds;
        this.fieldErrors = fieldErrors;
        this.code = code;
    }
}

// Dev uses the local backend; production builds call the same origin that served the app.
const BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)
    ?? (import.meta.env.DEV ? "http://localhost:8080" : "");
/**
 * Builds the shared URL parameters for paged and filtered book-list endpoints.
 * Uses server-compatible defaults and adds optional filters only when provided.
 */
export function toBookListSearchParams(query: Partial<BookListQuery> = {}): URLSearchParams {
    const page = query.page ?? 0;
    const size = query.size ?? BOOKS_PAGE_SIZE;
    const params = new URLSearchParams({
        page: String(page),
        size: String(size),
        sort: query.sort ?? "TITLE",
        direction: query.direction ?? "ASC",
    });

    if (query.status) params.set("status", query.status);
    if (query.genre) params.set("genre", query.genre);

    const q = toSearchTerm(query.q);
    if (q) params.set("q", q);
    return params;
}

/** Only constant-looking codes are accepted, so nothing else from the body can reach the UI. */
const CODE_PATTERN = /^[A-Z][A-Z0-9_]{0,49}$/;

/** Statuses whose JSON body may carry a machine-readable "code" property. */
const CODE_STATUSES = new Set([401, 403, 409, 429]);

const CSRF_COOKIE = "XSRF-TOKEN";
const CSRF_HEADER = "X-XSRF-TOKEN";
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function kindFor(status: number): ApiErrorKind {
    if (status === 400) return "validation";
    if (status === 401) return "unauthorized";
    if (status === 403) return "forbidden";
    if (status === 404) return "notFound";
    if (status === 409) return "conflict";
    if (status === 429) return "rateLimited";
    if (status === 503) return "busy";
    return "server";
}

/** Reads the CSRF token the server stored in a script-readable cookie. */
function readCsrfToken(): string | undefined {
    const entry = document.cookie.split("; ").find((part) => part.startsWith(`${CSRF_COOKIE}=`));
    return entry ? decodeURIComponent(entry.slice(CSRF_COOKIE.length + 1)) : undefined;
}

let csrfBootstrap: Promise<void> | null = null;

/**
 * Returns the CSRF token. If the cookie does not exist yet, one harmless GET makes the server
 * set it (even its 401 answer carries the cookie), then the cookie is read again.
 */
async function ensureCsrfToken(): Promise<string | undefined> {
    const existing = readCsrfToken();
    if (existing) return existing;
    if (!csrfBootstrap) {
        csrfBootstrap = fetch(`${BASE_URL}/api/users/me`, {
            credentials: "include",
            headers: { Accept: "application/json" },
        }).then(
            () => undefined,
            () => undefined,
        ).finally(() => { csrfBootstrap = null; });
    }
    await csrfBootstrap;
    return readCsrfToken();
}

let unauthorizedHandler: (() => void) | null = null;

/** Registers what happens when a protected request answers 401 (the session expired). */
export function setUnauthorizedHandler(handler: (() => void) | null) {
    unauthorizedHandler = handler;
}

let pendingDeletionHandler: (() => void) | null = null;

/** Registers what happens when the server says the account is pending deletion (for example, from another tab). */
export function setPendingDeletionHandler(handler: (() => void) | null) {
    pendingDeletionHandler = handler;
}

let connectionHandler: ((isOnline: boolean) => void) | null = null;

/**
 * Registers who is told whether the server could be reached.
 * Called with false when fetch itself fails (no answer at all) and with true for ANY HTTP answer,
 * even a 401 or a 500: the server is there, it just said no.
 */
export function setConnectionHandler(handler: ((isOnline: boolean) => void) | null) {
    connectionHandler = handler;
}

type RequestOptions = {
    method?: string;
    body?: unknown;
    signal?: AbortSignal;
    /** Set for the startup session check, where a 401 is a normal answer. */
    suppressUnauthorizedHandler?: boolean;
};

/** The only place that calls fetch for API requests. JSON in and out; ProblemDetail errors become ApiError. */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const method = (options.method ?? "GET").toUpperCase();
    const hasBody = options.body !== undefined;
    const headers: Record<string, string> = { Accept: "application/json" };
    if (hasBody) headers["Content-Type"] = "application/json";
    if (!SAFE_METHODS.has(method)) {
        const csrfToken = await ensureCsrfToken();
        if (csrfToken) headers[CSRF_HEADER] = csrfToken;
    }

    let response: Response;
    try {
        response = await fetch(`${BASE_URL}${path}`, {
            method,
            headers,
            body: hasBody ? JSON.stringify(options.body) : undefined,
            signal: options.signal,
            credentials: "include",
        });
    } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") throw error;
        connectionHandler?.(false);
        throw new ApiError("network", 0);
    }
    connectionHandler?.(true);

    if (!response.ok) {
        if (response.status === 401 && !options.suppressUnauthorizedHandler && !path.startsWith("/api/auth/")) {
            unauthorizedHandler?.();
        }
        const retry = Number(response.headers.get("Retry-After"));
        let fieldErrors: Record<string, string> | undefined;
        let code: string | undefined;
        const readsCode = CODE_STATUSES.has(response.status);
        if (response.status === 400 || readsCode) {
            try {
                const body = (await response.json()) as { errors?: Record<string, string>; code?: unknown };
                if (response.status === 400) fieldErrors = body.errors;
                if (readsCode && typeof body.code === "string" && CODE_PATTERN.test(body.code)) {
                    code = body.code;
                }
            } catch { /* no JSON body (for example Spring's default CSRF 403): fine */ }
        }
        if (code === "ACCOUNT_PENDING_DELETION") pendingDeletionHandler?.();
        throw new ApiError(kindFor(response.status), response.status,
            Number.isFinite(retry) && retry > 0 ? retry : undefined, fieldErrors, code);
    }
    if (response.status === 204) return undefined as T;
    const text = await response.text();
    if (!text) return undefined as T;
    try {
        return JSON.parse(text) as T;
    } catch {
        // For example an HTML page answered with 200.
        throw new ApiError("server", response.status);
    }
}

/** Serializable error for Redux state (class instances are not). */
export type UiError = {
    kind: ApiErrorKind;
    message: string;
    retryAfterSeconds?: number;
    code?: string;
    fieldErrors?: Record<string, string>;
};

const MESSAGES: Record<ApiErrorKind, string> = {
    validation: "Some of the details are not valid.",
    unauthorized: "Please log in again.",
    forbidden: "You are not allowed to do that.",
    notFound: "We could not find that.",
    conflict: "That change conflicts with the current state. Refresh and try again.",
    rateLimited: "Too many attempts. Please try again later.",
    busy: "The server is busy. Please try again in a moment.",
    network: "Cannot reach the server. Check your connection.",
    server: "Something went wrong on our side.",
};

/** Fallback for a rejected thunk that carries no payload. */
export const SERVER_ERROR: UiError = { kind: "server", message: MESSAGES.server };

/**
 * Messages chosen by the 401/403/409 code. Written here, never taken from the server (SEC-32).
 * RATE_LIMITED (429) is not listed: it is handled by its kind so the message can include the wait time.
 */
const CODE_MESSAGES: Record<string, string> = {
    SHELF_NAME_TAKEN: "You already have a shelf with this name.",
    SHELF_NOT_EMPTY: "Remove all books from this shelf before deleting it.",
    LAST_SHELF: "A book must stay on at least one shelf.",
    SAME_SHELF: "Choose a different shelf.",
    BOOK_ALREADY_ON_SHELF: "This book is already on that shelf.",
    LOCATION_LIMIT: "You can save at most 2 locations.",
    USERNAME_TAKEN: "This username is already taken.",
    EMAIL_TAKEN: "An account with this email already exists. Log in or use Forgot Password.",
    USERNAME_RESERVED: "This username is not allowed.",
    INVALID_CREDENTIALS: "Invalid email or password.",
    WRONG_PASSWORD: "The password is not correct.",
    ACCOUNT_PENDING_DELETION: "This account is pending deletion. Cancel the deletion to keep using it.",
    DELETION_ALREADY_DUE: "The grace period is over, so this account can no longer be restored.",
    ACCESS_DENIED: "The request was rejected. Refresh the page and try again.",
    DEMO_FULL: "The demo is full right now. Please try again later.",
};

/**
 * Messages for the keys of a 400 "errors" map (bean-validation field names and the
 * @AssertTrue method names of SignupRequest). Written here, never taken from the server (SEC-32).
 * One key can stand for several server rules (required / too long / spaces), so these are the
 * fallback; the precise message comes from the client-side check in types/users.ts.
 */
const FIELD_MESSAGES: Record<string, string> = {
    username: "Username must be 3 to 30 characters: letters, numbers and underscores.",
    email: "Enter a valid email address.",
    firstName: "First name is required, up to 50 characters, with no spaces.",
    lastName: "Last name is required, up to 50 characters, with no spaces.",
    passwordLengthValid: "Password must be 12 to 128 characters long.",
    passwordCharsValid: "Password can only contain English letters, numbers, spaces and standard symbols.",
    passwordNotCommon: "This password is too common or too easy to guess.",
    passwordDifferentFromAccountName: "Password must not be the same as your username or email.",
    title: "Title is required, up to 150 characters.",
    author: "Author is required, up to 100 characters.",
    description: "Description is required, up to 1000 characters.",
    genres: "Choose 1 to 5 genres.",
    condition: "Choose the book's condition.",
    status: "Choose a status.",
    price: "Price must be a number up to 1500.",
    onSaleConsistent: "A book for sale needs a price. Other books must not have one.",
    newPasswordDifferent: "Choose a new password that is different from the current one.",
    currentPassword: "Enter your current password.",

};

/** Frontend-owned messages for every known key of the server's field errors. Unknown keys are ignored. */
export function getFieldErrorMessages(error: unknown): Record<string, string> {
    const result: Record<string, string> = {};
    if (typeof error !== "object" || error === null || !("fieldErrors" in error)) return result;

    const fieldErrors = (error as { fieldErrors?: unknown }).fieldErrors;
    if (typeof fieldErrors !== "object" || fieldErrors === null) return result;

    for (const key of Object.keys(fieldErrors)) {
        if (Object.prototype.hasOwnProperty.call(FIELD_MESSAGES, key)) {
            result[key] = FIELD_MESSAGES[key];
        }
    }
    return result;
}

export function getFieldErrorMessage(field: string, error: unknown): string | undefined {
    return getFieldErrorMessages(error)[field];
}

/** The stable code (for example USERNAME_TAKEN) of whatever a thunk's unwrap() threw, if any. */
export function getUiErrorCode(error: unknown): string | undefined {
    if (typeof error === "object" && error !== null && "code" in error) {
        const code = (error as { code: unknown }).code;
        return typeof code === "string" ? code : undefined;
    }
    return undefined;
}

/** "30 seconds", "1 minute", "3 minutes" (rounded up, so the user never retries too early). */
export function formatRetryAfter(seconds: number): string {
    if (seconds < 60) return `${seconds} second${seconds === 1 ? "" : "s"}`;
    const minutes = Math.ceil(seconds / 60);
    return `${minutes} minute${minutes === 1 ? "" : "s"}`;
}

function messageFor(error: ApiError): string {
    if (error.kind === "rateLimited") {
        return error.retryAfterSeconds
            ? `Too many attempts. Try again in ${formatRetryAfter(error.retryAfterSeconds)}.`
            : MESSAGES.rateLimited;
    }
    return (error.code && CODE_MESSAGES[error.code]) || MESSAGES[error.kind];
}

export function toUiError(error: unknown): UiError {
    if (error instanceof ApiError) {
        return {
            kind: error.kind,
            message: messageFor(error),
            retryAfterSeconds: error.retryAfterSeconds,
            code: error.code,
            fieldErrors: error.fieldErrors,
        };
    }
    return { kind: "server", message: MESSAGES.server };
}

/**
 * Reads the user-facing message of whatever a thunk's unwrap() threw.
 * Thunks always reject with a UiError, so anything else gets the generic message.
 */
export function getUiErrorMessage(error: unknown): string {
    if (
        typeof error === "object" && error !== null
        && "kind" in error && typeof (error as { kind: unknown }).kind === "string"
        && "message" in error && typeof (error as { message: unknown }).message === "string"
    ) {
        return (error as UiError).message;
    }
    return MESSAGES.server;
}

/** Wraps a rejected thunk in an Error a form can show inline: the first field message, else the general one. */
export function toFormError(error: unknown): Error {
    const message = Object.values(getFieldErrorMessages(error))[0] ?? getUiErrorMessage(error);
    return new Error(message, { cause: error });
}