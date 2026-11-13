import type { LocationIdBrand, UserIdBrand } from "./brand";

export type Location = {
    ownerId: UserIdBrand;
    locationId: LocationIdBrand;
    city: string;
    street: string;
    houseNum?: string;
    apartmentNum?: string;
};

export type NewLocation = Omit<Location, "ownerId" | "locationId">;