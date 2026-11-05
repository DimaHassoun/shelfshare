/**Created By Dima H App BookShelf*/
import type { Shelf } from "../types/shelf";
import type { ShelfIdBrand, UserIdBrand } from "../types/brand";

export const mockShelves: Shelf[] = [
  { id: "shelf-1" as ShelfIdBrand, name: "Letting go, gently", ownerId: "1" as UserIdBrand },
  { id: "shelf-2" as ShelfIdBrand, name: "Stories for a rainy day", ownerId: "1" as UserIdBrand },
  { id: "shelf-3" as ShelfIdBrand, name: "Pass these along", ownerId: "3" as UserIdBrand },
  { id: "shelf-4" as ShelfIdBrand, name: "Mystery thriller", ownerId: "1" as UserIdBrand },
];