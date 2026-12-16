import type { Book, NewBook } from "../types/book.ts";
import type { BookIdBrand, ShelfIdBrand, UserIdBrand } from "../types/brand.ts";
import type { Shelf } from "../types/shelf.ts";
import type { ShelfSummary } from "../types/shelfSummary.ts";
import type { BookConditionDto, BookRequestDto, BookResponseDto, BookStatusDto, GenreDto, ShelfDto, ShelfSummaryDto } from "./dto.ts";

// Response DTO -> domain

const STATUS: Record<BookStatusDto, "display" | "sale" | "free"> = {
  DISPLAY: "display",
  FOR_SALE: "sale",
  GIVEAWAY: "free",
};

const CONDITION: Record<BookConditionDto, string> = {
  LIKE_NEW: "Like new",
  VERY_GOOD: "Very good",
  GOOD: "Good",
  WELL_LOVED: "Well loved",
};

export const toStatus = (status: BookStatusDto): "display" | "sale" | "free" => STATUS[status];
export const toConditionLabel = (condition: BookConditionDto) => CONDITION[condition];
export const toPriceLabel = (price: number | null) => (price === null ? "" : `₪${price}`);
export const toCreatedAt = (iso: string) => new Date(iso).toISOString();

export function toShelfSummary(dto: ShelfSummaryDto): ShelfSummary {
  return { id: dto.id as ShelfIdBrand, name: dto.name, ownerId: dto.ownerId as UserIdBrand, bookCount: dto.bookCount };
}

export function toShelf(dto: ShelfDto): Shelf {
  return { id: dto.id as ShelfIdBrand, name: dto.name, ownerId: dto.ownerId as UserIdBrand, ownerUsername: dto.ownerUsername };
}

export function toBook(dto: BookResponseDto): Book {
  const base = {
    id: dto.id as BookIdBrand,
    ownerId: dto.ownerId as UserIdBrand,
    ownerUsername: dto.ownerUsername,
    title: dto.title,
    author: dto.author,
    genre: dto.genres.map(toGenreLabel),
    description: dto.description,
    condition: toConditionLabel(dto.condition),
    createdAt: toCreatedAt(dto.createdAt),
  };

  const status = toStatus(dto.status);

  if (status === "sale") {
    return {
      ...base,
      status,
      price: toPriceLabel(dto.price),
    };
  }

  return { ...base, status };
}

// Domain/form -> request DTO

export function toStatusDto(status: Book["status"]): BookStatusDto {
  switch (status) {
    case "display": return "DISPLAY";
    case "sale": return "FOR_SALE";
    case "free": return "GIVEAWAY";
  }
}

export function toConditionDto(condition: string): BookConditionDto {
  switch (condition) {
    case "Like new": return "LIKE_NEW";
    case "Very good": return "VERY_GOOD";
    case "Good": return "GOOD";
    case "Well loved": return "WELL_LOVED";
    default: throw new Error(`Unknown book condition: ${condition}`);
  }
}

export function toPriceDto(price: string | undefined): number | null {
  if (price == null) return null;
  const amount = price.replace(/^[₪$]\s*/, "").replace(/[₪$]/g, "").trim();
  if (!amount) return null;
  const value = Number(amount);
  if (!Number.isFinite(value)) throw new Error(`Invalid book price: ${price}`);
  return value;
}
/**GENRE */
const GENRE_LABEL: Record<GenreDto, string> = {
  FICTION: "Fiction", NON_FICTION: "Non-Fiction", MYSTERY: "Mystery",
  SCIENCE_FICTION: "Science Fiction", FANTASY: "Fantasy", BIOGRAPHY: "Biography",
  HISTORY: "History", SELF_HELP: "Self-Help", ROMANCE: "Romance", THRILLER: "Thriller",
  PSYCHOLOGICAL_THRILLER: "Psychological Thriller", HORROR: "Horror",
  YOUNG_ADULT: "Young Adult", CHILDRENS: "Children's", POETRY: "Poetry",
  GRAPHIC_NOVEL: "Graphic Novel", CLASSIC: "Classic", ADVENTURE: "Adventure",
  SCIENCE: "Science", PHILOSOPHY: "Philosophy", RELIGION: "Religion", TRAVEL: "Travel",
  COOKING: "Cooking", ART: "Art", MUSIC: "Music", HEALTH: "Health", BUSINESS: "Business",
  EDUCATION: "Education", POLITICS: "Politics", SPORTS: "Sports", TECHNOLOGY: "Technology",
};

// TypeScript fails to compile if a backend genre is missing above.
// Make these labels identical to your form's genre list, then let the form and filter import GENRE_OPTIONS.
export const GENRE_OPTIONS: string[] = Object.values(GENRE_LABEL);

const GENRE_BY_LABEL = new Map<string, GenreDto>(
  (Object.entries(GENRE_LABEL) as [GenreDto, string][]).map(([dto, label]) => [label.toLowerCase(), dto]),
);

export const toGenreLabel = (genre: GenreDto) => GENRE_LABEL[genre];

export function toGenreDto(label: string): GenreDto {
  const dto = GENRE_BY_LABEL.get(label.trim().toLowerCase());
  if (!dto) throw new Error(`Unknown book genre: ${label}`);
  return dto;
}

export function toBookRequestDto(book: NewBook): BookRequestDto {
  const status = toStatusDto(book.status);
  const price = status === "FOR_SALE" ? toPriceDto(book.price) : null;
  if (status === "FOR_SALE" && (price === null || price <= 0)) {
    throw new Error("FOR_SALE books require a price greater than zero");
  }
  return {
    title: book.title.trim(),
    author: book.author.trim(),
    description: book.description.trim(),
    genres: book.genre.map(toGenreDto),
    condition: toConditionDto(book.condition),
    status,
    price,
  };
}
