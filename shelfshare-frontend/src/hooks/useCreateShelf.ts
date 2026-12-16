import { useAppDispatch } from "../Store/hooks.ts";
import { createOwnShelf } from "../Store/sliceOwnShelves.ts";
import { getUiErrorMessage } from "../api/http.ts";
import { notifyToast } from "../utils/toastEvents.ts";

/**
 * Returns the save handler for AddOrEditShelf in "create" mode.
 * It rejects with an Error whose message is safe to show inline (the form catches it).
 * The success toast fires only after the server answered.
 */
export default function useCreateShelf(onCreated: () => void) {
  const dispatch = useAppDispatch();

  return async function createShelf(name: string): Promise<void> {
    try {
      await dispatch(createOwnShelf({ name })).unwrap();
    } catch (error) {
      throw new Error(getUiErrorMessage(error), { cause: error });
    }
    notifyToast("Shelf created.");
    onCreated();
  };
}