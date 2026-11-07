import type { LocationIdBrand, UserIdBrand } from "./brand";

export type location = {
    ownerId: UserIdBrand;
    locationId: LocationIdBrand;
    city: string;
    street: string;
    houseNum?: string;
    apartmentNum?: string;
};