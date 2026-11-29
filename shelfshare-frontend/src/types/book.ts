import type { BookIdBrand, UserIdBrand } from "./brand";

type BookBase = {
  id: BookIdBrand;
  ownerId: UserIdBrand;
  title: string;
  author: string;
  genre: string[];
  description: string;
  condition: string;
  createdAt: string; // ISO date string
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