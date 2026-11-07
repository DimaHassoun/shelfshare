import type { LocationIdBrand, UserIdBrand } from "../types/brand"
import type { location } from "../types/location.ts"
export const mockLocation: location[] = [
    {
       ownerId: '1' as UserIdBrand,
        locationId: "johndoeShelf" as LocationIdBrand,
        city: "Haifa",
        street: "abba Hushi"
    },
    {
        ownerId: '2' as UserIdBrand,
        locationId: "sarahsmithShelf" as LocationIdBrand,
        city: "Tel Aviv",
        street: "Rothschild Boulevard"
    },
    {
       ownerId: '3' as UserIdBrand,
        locationId: "mjohnsonShelf" as LocationIdBrand,
        city: "Tel Aviv",
        street: "HaYarkon Street"
    },
]