import type { ShelfIdBrand, UserIdBrand } from "./brand";
export type Shelf = {
    id: ShelfIdBrand;
    name: string,
    ownerId: UserIdBrand,
    Location?: string,
    street?: string,
    houseNum?: string,
    apartmentNum?: string,
    entrance?: string,
    floor?: string,
    PostalCode?: string,
};