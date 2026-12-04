export type ApiErrorKind =
    | "validation" | "unauthorized" | "notFound" | "conflict" | "busy" | "network" | "server";

/** Carries no server text on purpose (SEC-32): the UI shows messages written here. */
export class ApiError extends Error {
    readonly kind: ApiErrorKind;
    readonly status: number;
    readonly retryAfterSeconds?: number;
    readonly fieldErrors?: Record<string, string>;

    constructor(
        kind: ApiErrorKind,
        status: number,
        retryAfterSeconds?: number,
        fieldErrors?: Record<string, string>,
    ) {
        super(kind);

        this.name = "ApiError";
        this.kind = kind;
        this.status = status;
        this.retryAfterSeconds = retryAfterSeconds;
        this.fieldErrors = fieldErrors;
    }
}

const BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "http://localhost:8080";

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
        if (response.status === 400) {
            try {
                const body = (await response.json()) as { errors?: Record<string, string> };
                fieldErrors = body.errors;
            } catch { /* no body: fine */ }
        }
        throw new ApiError(kindFor(response.status), response.status,
            Number.isFinite(retry) && retry > 0 ? retry : undefined, fieldErrors);
    }
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
}

/** Serializable error for Redux state (class instances are not). */
export type UiError = { kind: ApiErrorKind; message: string; retryAfterSeconds?: number };

const MESSAGES: Record<ApiErrorKind, string> = {
    validation: "Some of the details are not valid.",
    unauthorized: "Please log in again.",
    notFound: "We could not find that.",
    conflict: "That change conflicts with the current state. Refresh and try again.",
    busy: "The server is busy. Please try again in a moment.",
    network: "Cannot reach the server. Check your connection.",
    server: "Something went wrong on our side.",
};

export function toUiError(error: unknown): UiError {
    if (error instanceof ApiError) {
        return { kind: error.kind, message: MESSAGES[error.kind], retryAfterSeconds: error.retryAfterSeconds };
    }
    return { kind: "server", message: MESSAGES.server };
}