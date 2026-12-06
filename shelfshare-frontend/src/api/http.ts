export type ApiErrorKind =
    | "validation" | "unauthorized" | "notFound" | "conflict" | "busy" | "network" | "server";

/** Carries no server text on purpose (SEC-32): the UI shows messages written here. */
export class ApiError extends Error {
    readonly kind: ApiErrorKind;
    readonly status: number;
    readonly retryAfterSeconds?: number;
    readonly fieldErrors?: Record<string, string>;
    /** Stable machine-readable code of a 409 response (for example SHELF_NAME_TAKEN). */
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

const BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "http://localhost:8080";

/** Only constant-looking codes are accepted, so nothing else from the body can reach the UI. */
const CODE_PATTERN = /^[A-Z][A-Z0-9_]{0,49}$/;

function kindFor(status: number): ApiErrorKind {
    if (status === 400) return "validation";
    if (status === 401 || status === 403) return "unauthorized";
    if (status === 404) return "notFound";
    if (status === 409) return "conflict";
    if (status === 503) return "busy";
    return "server";
}

type RequestOptions = { method?: string; body?: unknown; signal?: AbortSignal };

/** The only place that calls fetch. JSON in and out; ProblemDetail errors become ApiError. */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const hasBody = options.body !== undefined;
    let response: Response;
    try {
        response = await fetch(`${BASE_URL}${path}`, {
            method: options.method ?? "GET",
            headers: { Accept: "application/json", ...(hasBody ? { "Content-Type": "application/json" } : {}) },
            body: hasBody ? JSON.stringify(options.body) : undefined,
            signal: options.signal,
            // credentials: "include" arrives with sessions (Roadmap 7)
        });
    } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") throw error;
        throw new ApiError("network", 0);
    }

    if (!response.ok) {
        const retry = Number(response.headers.get("Retry-After"));
        let fieldErrors: Record<string, string> | undefined;
        let code: string | undefined;
        if (response.status === 400 || response.status === 409) {
            try {
                const body = (await response.json()) as { errors?: Record<string, string>; code?: unknown };
                if (response.status === 400) fieldErrors = body.errors;
                if (response.status === 409 && typeof body.code === "string" && CODE_PATTERN.test(body.code)) {
                    code = body.code;
                }
            } catch { /* no body: fine */ }
        }
        throw new ApiError(kindFor(response.status), response.status,
            Number.isFinite(retry) && retry > 0 ? retry : undefined, fieldErrors, code);
    }
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
}

/** Serializable error for Redux state (class instances are not). */
export type UiError = { kind: ApiErrorKind; message: string; retryAfterSeconds?: number; code?: string };

const MESSAGES: Record<ApiErrorKind, string> = {
    validation: "Some of the details are not valid.",
    unauthorized: "Please log in again.",
    notFound: "We could not find that.",
    conflict: "That change conflicts with the current state. Refresh and try again.",
    busy: "The server is busy. Please try again in a moment.",
    network: "Cannot reach the server. Check your connection.",
    server: "Something went wrong on our side.",
};

/** Messages chosen by the 409 code. Written here, never taken from the server (SEC-32). */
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
};

export function toUiError(error: unknown): UiError {
    if (error instanceof ApiError) {
        const message = (error.code && CODE_MESSAGES[error.code]) || MESSAGES[error.kind];
        return { kind: error.kind, message, retryAfterSeconds: error.retryAfterSeconds, code: error.code };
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