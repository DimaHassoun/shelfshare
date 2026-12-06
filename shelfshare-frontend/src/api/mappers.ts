import type { ShelfIdBrand, UserIdBrand } from "../types/brand.ts";
import type { Shelf } from "../types/shelf.ts";
import type { ShelfSummary } from "../types/shelfSummary.ts";
import type { BookConditionDto, BookStatusDto, ShelfDto, ShelfSummaryDto } from "./dto.ts";

export function toShelfSummary(dto: ShelfSummaryDto): ShelfSummary {
  return { id: dto.id as ShelfIdBrand, name: dto.name, ownerId: dto.ownerId as UserIdBrand, bookCount: dto.bookCount };
}

export function toShelf(dto: ShelfDto): Shelf {
  return { id: dto.id as ShelfIdBrand, name: dto.name, ownerId: dto.ownerId as UserIdBrand };
}

// For the books slice later. Labels must match BookForm's options.
const STATUS: Record<BookStatusDto, "display" | "sale" | "free"> = {
  DISPLAY: "display", FOR_SALE: "sale", GIVEAWAY: "free",
};
const CONDITION: Record<BookConditionDto, string> = {
  LIKE_NEW: "Like new", VERY_GOOD: "Very good", GOOD: "Good", WELL_LOVED: "Well loved",
};
export const toStatus = (s: BookStatusDto) => STATUS[s];
export const toConditionLabel = (c: BookConditionDto) => CONDITION[c];
export const toPriceLabel = (price: number | null) => (price === null ? "" : `₪${price}`);
export const toCreatedAt = (iso: string) => new Date(iso); // compare as dates, never as strings