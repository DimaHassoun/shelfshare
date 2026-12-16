import type { RootState } from "../Store/store.ts";
import { configureStore, type ThunkDispatch, type UnknownAction } from "@reduxjs/toolkit";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as shelfApi from "../api/booksShelfApi.ts";
import booksShelfReducer, { loadShelfBooks } from "../Store/sliceBooksShelf.ts";
import type { Book } from "../types/book.ts";
import type { ShelfIdBrand } from "../types/brand.ts";

vi.mock("../api/booksShelfApi.ts");

type Page = Awaited<ReturnType<typeof shelfApi.fetchShelfBooks>>;

const SHELF_A = "shelf-a" as ShelfIdBrand;
const SHELF_B = "shelf-b" as ShelfIdBrand;

const book = (id: string) => ({ id, title: id }) as unknown as Book;
const page = (ids: string[], total: number): Page => ({
  items: ids.map(book), page: 0, size: 24, total, totalPages: Math.ceil(total / 24),
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => { resolve = r; });
  return { promise, resolve };
}

type TestDispatch = ThunkDispatch<RootState, unknown, UnknownAction>;

function makeStore() {
  const store = configureStore({ reducer: { booksShelf: booksShelfReducer } });
  return {
    getState: store.getState,
    dispatch: store.dispatch as unknown as TestDispatch,
  };
}

describe("booksShelf slice", () => {
  beforeEach(() => vi.resetAllMocks());

  it("ignores a stale response that arrives after a newer one", async () => {
    const first = deferred<Page>();
    const second = deferred<Page>();
    vi.mocked(shelfApi.fetchShelfBooks)
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);
    const store = makeStore();

    const p1 = store.dispatch(loadShelfBooks({ shelfId: SHELF_A, query: { page: 0 } }));
    const p2 = store.dispatch(loadShelfBooks({ shelfId: SHELF_A, query: { page: 1 } }));

    second.resolve(page(["new"], 1));
    await p2;
    first.resolve(page(["old"], 1)); // the old request answers last
    await p1;

    expect(store.getState().booksShelf.items.map((b) => b.id)).toEqual(["new"]);
  });

  it("resets the paging numbers when another shelf starts loading", async () => {
    vi.mocked(shelfApi.fetchShelfBooks).mockResolvedValueOnce(page(["a1"], 100));
    const store = makeStore();
    await store.dispatch(loadShelfBooks({ shelfId: SHELF_A }));
    expect(store.getState().booksShelf.total).toBe(100);

    const never = deferred<Page>(); // shelf B stays pending
    vi.mocked(shelfApi.fetchShelfBooks).mockReturnValueOnce(never.promise);
    void store.dispatch(loadShelfBooks({ shelfId: SHELF_B }));

    const s = store.getState().booksShelf;
    expect(s.items).toEqual([]);
    expect(s.total).toBe(0);
    expect(s.totalPages).toBe(0);
    expect(s.page).toBe(0);
  });
});