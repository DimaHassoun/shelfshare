import { useAppDispatch } from "../Store/hooks.ts";
import { updateOwnShelf } from "../Store/sliceOwnShelves.ts";
import { toFormError } from "../api/http.ts";
import { notifyToast } from "../utils/toastEvents.ts";
import type { ShelfIdBrand } from "../types/brand.ts";

/** Save handler for AddOrEditShelf in "edit" mode. Rejects with an inline-safe Error. */
export default function useRenameShelf(onRenamed: () => void) {
  const dispatch = useAppDispatch();

  return async function renameShelf(id: ShelfIdBrand, name: string): Promise<void> {
    try {
      await dispatch(updateOwnShelf({ id, name })).unwrap();
    } catch (error) {
      throw toFormError(error);
    }
    notifyToast("Shelf name updated.");
    onRenamed();
  };
}