import { createSelector, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { mockLocation } from "../data/mockLocation";
import type { Location, NewLocation } from "../types/location";
import type { LocationIdBrand, UserIdBrand } from "../types/brand";
import type { RootState } from "./store.ts";
const initialState = { mockLocation };

const locationSlice = createSlice({
    name: "locations",
    initialState,
    reducers: {
        addLocation: {
            prepare: (location: NewLocation & { ownerId: UserIdBrand }) => ({
                payload: { ...location, locationId: crypto.randomUUID() as LocationIdBrand },
            }),
            reducer: (state, action: PayloadAction<Location>) => {
                const existing = state.mockLocation.find((entry) => entry.locationId === action.payload.locationId);
                const locationToAdd = action.payload;
                if (!existing && locationToAdd.locationId && locationToAdd.ownerId && locationToAdd.city.trim() && locationToAdd.street.trim()) {
                    state.mockLocation.push(locationToAdd);
                }
            },
        },
        removeLocation: (state, action: PayloadAction<LocationIdBrand>) => {
            state.mockLocation = state.mockLocation.filter((entry) => entry.locationId !== action.payload);
        },
    },
});
export const { addLocation, removeLocation } = locationSlice.actions;
export default locationSlice.reducer;

export function formatAddress(location: Location): string {
    return [
        location.city,
        location.street,
        location.houseNum,
        location.apartmentNum,
    ]
        .filter((part) => part)
        .join(", ");
}

export const selectFullLocation = createSelector(
    [
        (state: RootState) => state.locations.mockLocation,
        (_state: RootState, locationId: LocationIdBrand) => locationId,
        (_state: RootState, _locationId: LocationIdBrand, ownerId?: UserIdBrand) => ownerId,
    ],
    (locations, locationId, ownerId): string | null => {
        const location = locations.find(
            (entry) => entry.locationId === locationId && (!ownerId || entry.ownerId === ownerId),
        );
        return location ? formatAddress(location) : null;
    },
);

export const selectAllLocationOwendByUserId = createSelector(
    [
        (state: RootState) => state.locations.mockLocation,
        (_state: RootState, userId: UserIdBrand) => userId,
    ],
    (locations: Location[], userId: UserIdBrand) =>
        locations.filter((l) => l.ownerId == userId)
);
