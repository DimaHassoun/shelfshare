import type { BookStatus } from "./bookStatus.ts";
export type Book = {
  id: string;
  ownerId: string;
  title: string;
  author: string;
  genre: string;
  description: string;
  condition: string;
  status: BookStatus;
  price?: string;
  shelfId: string;
  createdAt: string;
  photo: string;
};
