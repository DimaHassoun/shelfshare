

type BookBase = {
  id: string;
  ownerId: string;
  title: string;
  author: string;
  genre: string;
  description: string;
  condition: string;
  createdAt: string;
  photo: string;
};

export type Book =
  | (BookBase & { status: "free" })
  | (BookBase & { status: "sale"; price: string });
