export type PageDto<T> = { items: T[]; page: number; size: number; total: number; totalPages: number };

export type ShelfSummaryDto = { id: string; name: string; ownerId: string; bookCount: number };

/** Response of POST and PUT /api/shelves (ShelfResponse). Plain strings: the server knows no brands. */
export type ShelfDto = { id: string; name: string; ownerId: string };

/** Request body of POST and PUT /api/shelves. Only client-editable fields (SEC-04). */
export type ShelfRequestDto = { name: string };

export type BookStatusDto = "DISPLAY" | "FOR_SALE" | "GIVEAWAY";
export type BookConditionDto = "LIKE_NEW" | "VERY_GOOD" | "GOOD" | "WELL_LOVED";