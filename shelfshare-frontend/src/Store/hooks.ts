import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "./store.ts";
import type { UserIdBrand } from "../types/brand.ts";
import { selectAuthUser } from "./sliceAuth.ts";

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
export function useCurrentUserId(): UserIdBrand {
  const user = useAppSelector(selectAuthUser);
  return (user?.id ?? "") as UserIdBrand; // no throw: during logout the page is still mounted for one render
}
