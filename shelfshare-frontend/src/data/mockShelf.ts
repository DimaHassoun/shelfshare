/**Created By Dima H App BookShelf*/
import type { Shelf } from "../types/shelf";
import type { ShelfIdBrand, UserIdBrand } from "../types/brand";

export const mockShelves: Shelf[] = [
  { id: "shelf-1" as ShelfIdBrand, name: "Shelf 1", ownerId: "1" as UserIdBrand },
  { id: "shelf-2" as ShelfIdBrand, name: "shelf 2", ownerId: "1" as UserIdBrand },
  { id: "shelf-3" as ShelfIdBrand, name: "User 3 shelf", ownerId: "3" as UserIdBrand },
  { id: "shelf-4" as ShelfIdBrand, name: "shelf 3", ownerId: "1" as UserIdBrand },
   { id: "shelf-5" as ShelfIdBrand, name: "emily's shelf", ownerId: "4" as UserIdBrand },
];