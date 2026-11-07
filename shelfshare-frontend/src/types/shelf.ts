import type { ShelfIdBrand, UserIdBrand , LocationIdBrand} from "./brand";
export type Shelf = {
    id: ShelfIdBrand;
    name: string,
    ownerId: UserIdBrand,
    publicLocationId?: LocationIdBrand ,
};