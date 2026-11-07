import { createSelector, createSlice } from "@reduxjs/toolkit";
import { mockLocation } from "../data/mockLocation";
import type { location } from "../types/location";
import type { LocationIdBrand, UserIdBrand } from "../types/brand";
const initialState = { mockLocation };

const locationSlice = createSlice({
    name: "locations",
    initialState,
    reducers: {
        addLocation: (state, action) => {
            const existing = state.mockLocation.find((entry) => entry.locationId === action.payload.locationId);
            const locationToAdd = action.payload;
            if (!existing && locationToAdd.locationId && locationToAdd.ownerId && locationToAdd.city.trim() && locationToAdd.street.trim()) {
                state.mockLocation.push(locationToAdd);
            }
        },
        removeLocation: (state, action) => {
            state.mockLocation = state.mockLocation.filter((entry) => entry.locationId !== action.payload);
        },
    },
});
export const { addLocation, removeLocation } = locationSlice.actions;
export default locationSlice.reducer;

type FullLocationSelectorState = {
    locations: { mockLocation: location[] };
};

export const selectFullLocation = createSelector(
    [
        (state: FullLocationSelectorState) => state.locations.mockLocation,
        (_state: FullLocationSelectorState, locationId: LocationIdBrand) => locationId,
        (_state: FullLocationSelectorState, _locationId: LocationIdBrand, ownerId?: UserIdBrand) => ownerId,
    ],
    (locations, locationId, ownerId): string | null => {
        const shelfLocation = locations.find(
            (entry) => entry.locationId === locationId && (!ownerId || entry.ownerId === ownerId),
        );
        if (!shelfLocation) return null;

        return [
            shelfLocation.city,
            shelfLocation.street,
            shelfLocation.houseNum,
            shelfLocation.apartmentNum,
        ]
            .filter((part) => part)
            .join(", ");
    },
);

export const selectAllLocationOwendByUserId = createSelector(
    [
        (state: FullLocationSelectorState) => state.locations.mockLocation,
        (_state: FullLocationSelectorState, userId: UserIdBrand) => userId,
    ],
    (locations: location[], userId: UserIdBrand) =>
        locations.filter((l) => l.ownerId == userId)
);
