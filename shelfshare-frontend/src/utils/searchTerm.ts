export const MIN_SEARCH_LENGTH = 2;
export const MAX_SEARCH_LENGTH = 50;

export function toSearchTerm(
    raw: string | null | undefined
): string | undefined {
    const text = raw?.trim() ?? "";

    return text.length >= MIN_SEARCH_LENGTH
        ? text.slice(0, MAX_SEARCH_LENGTH)
        : undefined;
}