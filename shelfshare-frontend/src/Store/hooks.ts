import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "./store.ts";
import { selectCurrentUserId } from "./sliceUsers.ts";

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
export const useCurrentUserId = () => useAppSelector(selectCurrentUserId);
