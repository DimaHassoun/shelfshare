import type { BookIdBrand, UserIdBrand } from "./brand";

type BookBase = {
  id: BookIdBrand;
  ownerId: UserIdBrand;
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
