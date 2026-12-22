import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "./store.ts";
import type { Book } from "../types/book.ts";
import { selectAuthUser } from "./sliceAuth.ts";

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();

/** True when the signed-in user owns the book. Usernames are unique. The server stays the authority. */
export function useIsOwnBook(book: Pick<Book, "ownerUsername">): boolean {
  const username = useAppSelector(selectAuthUser)?.username;
  return username !== undefined && book.ownerUsername === username;
}