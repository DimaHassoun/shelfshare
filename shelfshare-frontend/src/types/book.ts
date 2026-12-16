import type { BookIdBrand, UserIdBrand } from "./brand";

export const MAX_BOOK_PRICE = 1500;

type BookBase = {
  id: BookIdBrand;
  ownerId: UserIdBrand;
  ownerUsername?: string;
  title: string;
  author: string;
  genre: string[];
  description: string;
  condition: string;
  createdAt: string; 
  photo?: string;
};

export type Book =
  | (BookBase & { status: "free" })
  | (BookBase & { status: "sale"; price: string })
  | (BookBase & { status: "display" });

export type NewBook = Omit<Book, "id" | "ownerId" | "status" | "price"> & {
  status: Book["status"];
  price?: string;
};

export const getPriceError = (price: string): string | null => {
  const amount = price.replace(/^₪\s*/, "");
  if (!/^\d+$/.test(amount)) {
    return "Price must contain only numbers";
  }
  return null;
}

/** Same rules as the server's BookRequest, so the user sees the reason before any request. */
export function getBookError(book: NewBook): string | null {
  const title = book.title.trim();
  const author = book.author.trim();
  const description = book.description.trim();
  if (!title) return "Title is required.";
  if (title.length > 150) return "Title must be at most 150 characters.";
  if (!author) return "Author is required.";
  if (author.length > 100) return "Author must be at most 100 characters.";
  if (!description) return "Description is required.";
  if (description.length > 1000) return "Description must be at most 1000 characters.";
  if (book.genre.length < 1) return "Choose at least one genre.";
  if (book.genre.length > 5) return "A book can have at most 5 genres.";
  if (book.status === "sale") {
    const raw = (book.price ?? "").trim();
    if (!raw) return "A book for sale needs a price.";
    const formatError = getPriceError(raw);
    if (formatError) return formatError;
    const value = Number(raw.replace(/^₪\s*/, ""));
    if (value <= 0 || value > MAX_BOOK_PRICE) return `Price must be between 1 and ${MAX_BOOK_PRICE}.`;
  }
  return null;
}