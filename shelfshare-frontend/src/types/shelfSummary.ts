import type { ShelfIdBrand, UserIdBrand } from "./brand.ts";

export type ShelfSummary = { id: ShelfIdBrand; name: string; ownerId: UserIdBrand; bookCount: number };