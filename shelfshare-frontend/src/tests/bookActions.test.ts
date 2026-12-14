import { configureStore, type ThunkDispatch, type UnknownAction } from "@reduxjs/toolkit";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as bookApi from "../api/bookApi.ts";
import * as shelvesApi from "../api/shelvesApi.ts";
import { ApiError } from "../api/http.ts";
import ownerBooksReducer from "../Store/sliceOwnerBooks.ts";
import booksShelfReducer from "../Store/sliceBooksShelf.ts";
import ownShelvesReducer from "../Store/sliceOwnShelves.ts";
import { deleteBook } from "../Store/bookActions.ts";
import type { RootState } from "../Store/store.ts";
import type { BookIdBrand, ShelfIdBrand } from "../types/brand.ts";

vi.mock("../api/bookApi.ts");
vi.mock("../api/shelvesApi.ts");
vi.mock("../api/booksShelfApi.ts");

type TestDispatch = ThunkDispatch<RootState, unknown, UnknownAction>;

function makeStore() {
  const store = configureStore({
    reducer: { ownerBooks: ownerBooksReducer, booksShelf: booksShelfReducer, ownShelves: ownShelvesReducer },
  });
  return { getState: store.getState, dispatch: store.dispatch as unknown as TestDispatch };
}

const ids = { bookId: "b1" as BookIdBrand, shelfId: "s1" as ShelfIdBrand };

describe("deleteBook", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(bookApi.fetchOwnerBookCount).mockResolvedValue(4);
    vi.mocked(shelvesApi.fetchOwnShelves).mockResolvedValue([]);
  });

  it("treats a 404 as success and refreshes the book count", async () => {
    vi.mocked(bookApi.deleteBookById).mockRejectedValue(new ApiError("notFound", 404));
    const store = makeStore();

    const result = await store.dispatch(deleteBook(ids));

    expect(result.type).toBe("books/delete/fulfilled");
    await vi.waitFor(() => expect(store.getState().ownerBooks.total).toBe(4));
  });

  it("rejects on a server error and does not refresh", async () => {
    vi.mocked(bookApi.deleteBookById).mockRejectedValue(new ApiError("server", 500));
    const store = makeStore();

    const result = await store.dispatch(deleteBook(ids));

    expect(result.type).toBe("books/delete/rejected");
    expect(bookApi.fetchOwnerBookCount).not.toHaveBeenCalled();
  });
});