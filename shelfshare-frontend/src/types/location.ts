import type { CityDto } from "../api/dto.ts";
import type { LocationIdBrand } from "./brand";

/** Mirrors LocationService.MAX_LOCATION on the server, which stays the authority. */
export const MAX_LOCATIONS = 2;

/** Owner view of a saved location. street may be null since V19. */
export type Location = {
    id: LocationIdBrand;
    city: CityDto;
    street: string | null;
    houseNum: string | null;
    apartmentNum: string | null;
};

/** Form draft: the city is typed text that must resolve to a listed city. */
export type LocationDraft = {
    cityText: string;
    street: string;
    houseNum: string;
    apartmentNum: string;
};