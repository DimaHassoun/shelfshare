import type { ShelfIdBrand, UserIdBrand } from "./brand";
export type Shelf = {
    id: ShelfIdBrand;
    name: string,
    ownerId: UserIdBrand,
    ownerUsername?: string,
};