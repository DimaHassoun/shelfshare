export type PageDto<T> = { items: T[]; page: number; size: number; total: number; totalPages: number };

export type ShelfSummaryDto = { id: string; name: string; ownerId: string; bookCount: number };

export type BookStatusDto = "DISPLAY" | "FOR_SALE" | "GIVEAWAY";
export type BookConditionDto = "LIKE_NEW" | "VERY_GOOD" | "GOOD" | "WELL_LOVED";