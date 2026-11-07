import { useState, type FormEvent } from "react";
import { useDispatch, useSelector } from "react-redux";
import { MapPin, Trash2, X } from "lucide-react";
import type { location } from "../../types/location.ts";
import type { LocationIdBrand, ShelfIdBrand, UserIdBrand } from "../../types/brand.ts";
import type { RootState } from "../../Store/store.ts";
import { addLocation, removeLocation, selectAllLocationOwendByUserId, selectFullLocation } from "../../Store/sliceLocation.ts";
import { addLocation as assignLocationToShelf, clearShelfLocation, selectShelvesByUserId } from "../../Store/sliceShelf.ts";
import { getUserInfoById, updateUser } from "../../Store/sliceUsers.ts";
import ConfirmationMessage from "../ConfirmationMessage/ConfirmationMessage.tsx";
import styles from "./AddEditLocation.module.css";

type Props = {
    actionType: "addANew" | "select";
    whereToAdd: "shelf" | "profile";
    ShelfId?: ShelfIdBrand;
    ownerId: UserIdBrand;
    theLocation?: location;
    onSave: () => void;
    onCancel: () => void;
};

type CreationMode = "choice" | "existing" | "new";

export default function AddEditLocation({ actionType, whereToAdd, ShelfId, ownerId, theLocation, onSave, onCancel }: Props) {
    const dispatch = useDispatch();
    const userShelves = useSelector((state: RootState) => selectShelvesByUserId(state, ownerId));
    const ownedLocations = useSelector((state: RootState) => selectAllLocationOwendByUserId(state, ownerId));
    const locationLabels = useSelector((state: RootState) =>
        ownedLocations.map((ownedLocation) => selectFullLocation(state, ownedLocation.locationId)),
    );
    const profile = useSelector((state: RootState) => getUserInfoById(state.users, ownerId));

    const [creationMode, setCreationMode] = useState<CreationMode>(
        actionType === "addANew" ? "new" : theLocation ? "existing" : "choice",
    );
    const [draftLocation, setDraftLocation] = useState<location>(() => theLocation ? { ...theLocation } : {
        ownerId,
        locationId: "new-location" as LocationIdBrand,
        city: "",
        street: "",
        houseNum: "",
        apartmentNum: "",
    });
    const [shelfId, setShelfId] = useState<ShelfIdBrand | undefined>(() =>
        userShelves.some((shelf) => shelf.id === ShelfId) ? ShelfId : userShelves[0]?.id ?? ShelfId,
    );
    const [selectedLocationId, setSelectedLocationId] = useState<LocationIdBrand | null>(theLocation?.locationId ?? null);
    const [pendingDelete, setPendingDelete] = useState<location | null>(null);
    const [isSaveConfirmationOpen, setIsSaveConfirmationOpen] = useState(false);
    const [formError, setFormError] = useState("");

    function assignLocation(locationId: LocationIdBrand) {
        if (whereToAdd === "shelf") {
            if (!shelfId) return;
            dispatch(assignLocationToShelf({ id: shelfId, locationId }));
        } else {
            dispatch(updateUser({ userId: ownerId, changes: { publicLocationId: locationId } }));
        }
    }

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (whereToAdd === "shelf" && !userShelves.length) return;
        const city = draftLocation.city.trim();
        const street = draftLocation.street.trim();
        if (!city || !street) {
            setFormError("Enter both a city and a street.");
            return;
        }
        setDraftLocation((currentLocation) => ({ ...currentLocation, city, street }));
        setFormError("");
        setIsSaveConfirmationOpen(true);
    }

    function confirmSave() {
        if (creationMode === "new") {
            const locationToSave: location = {
                ...draftLocation,
                ownerId,
                locationId: crypto.randomUUID() as LocationIdBrand,
            };
            dispatch(addLocation(locationToSave));
            assignLocation(locationToSave.locationId);
        } else if (selectedLocationId) {
            assignLocation(selectedLocationId);
        }
        setIsSaveConfirmationOpen(false);
        onSave();
    }

    function confirmDelete() {
        if (!pendingDelete) return;
        const locationId = pendingDelete.locationId;
        dispatch(removeLocation(locationId));
        if (profile?.publicLocationId === locationId) {
            dispatch(updateUser({ userId: ownerId, changes: { publicLocationId: undefined } }));
        }
        userShelves
            .filter((shelf) => shelf.publicLocationId === locationId)
            .forEach((shelf) => dispatch(clearShelfLocation(shelf.id)));
        if (selectedLocationId === locationId) setSelectedLocationId(null);
        setPendingDelete(null);
    }

    if (pendingDelete) {
        return (
            <ConfirmationMessage
                actionType="Danger"
                message="Delete this location?"
                confirmationMessage={`This will remove ${pendingDelete.city}, ${pendingDelete.street} and unlink it from any shelf or profile using it.`}
                confirmLabel="Delete location"
                cancelLabel="Keep location"
                affirmationMessage="The location has been deleted."
                onConfirm={confirmDelete}
                onCancel={() => setPendingDelete(null)}
            />
        );
    }

    if (isSaveConfirmationOpen) {
        const isNewLocation = creationMode === "new";
        return (
            <ConfirmationMessage
                actionType="inform&confirmation"
                message={isNewLocation ? "Add this location?" : "Use this location?"}
                confirmationMessage={isNewLocation
                    ? "Do you want to save this location and assign it to your selected destination?"
                    : "Do you want to assign this location to your selected destination?"}
                confirmLabel={isNewLocation ? "Add location" : "Use location"}
                cancelLabel="Back"
                affirmationMessage={isNewLocation ? "The location has been added." : "The location has been assigned."}
                onConfirm={confirmSave}
                onCancel={() => setIsSaveConfirmationOpen(false)}
            />
        );
    }

    if (creationMode === "choice") {
        return (
            <section className={styles.form}>
                <div className={styles.heading}>
                    <div><p className={styles.eyebrow}>Location</p><h2>Choose a location</h2></div>
                    <button type="button" className={styles.closeButton} onClick={onCancel} aria-label="Close location form"><X size={18} /></button>
                </div>
                <button type="button" className={styles.saveButton} onClick={() => setCreationMode("existing")} disabled={!ownedLocations.length}>
                    Use an existing location
                </button>
                {!ownedLocations.length && <p className={styles.emptyMessage}>You do not have any saved locations yet.</p>}
                <button type="button" className={styles.secondaryButton} onClick={() => setCreationMode("new")}>Add a new location</button>
                <button type="button" className={styles.cancelButton} onClick={onCancel}>Cancel</button>
            </section>
        );
    }

    if (creationMode === "existing") {
        return (
            <section className={styles.form}>
                <div className={styles.heading}>
                    <div><p className={styles.eyebrow}>Your saved places</p><h2>Select a location</h2></div>
                    <button type="button" className={styles.closeButton} onClick={onCancel} aria-label="Close location form"><X size={18} /></button>
                </div>
                {whereToAdd === "shelf" && (
                    <label>Which shelf?
                        <select value={shelfId ?? ""} onChange={(event) => setShelfId(event.target.value as ShelfIdBrand)} required>
                            {userShelves.map((shelf) => <option key={shelf.id} value={shelf.id}>{shelf.name}</option>)}
                        </select>
                    </label>
                )}
                <div className={styles.locationList}>
                    {ownedLocations.map((ownedLocation, index) => (
                        <div key={ownedLocation.locationId} className={`${styles.locationOption} ${selectedLocationId === ownedLocation.locationId ? styles.selected : ""}`}>
                            <label className={styles.locationChoice}>
                                <input
                                    type="radio"
                                    name="selectedLocation"
                                    value={ownedLocation.locationId}
                                    checked={selectedLocationId === ownedLocation.locationId}
                                    onChange={() => setSelectedLocationId(ownedLocation.locationId)}
                                />
                                <MapPin size={17} />
                                <span>
                                    <strong>{locationLabels[index] ?? "Address unavailable"}</strong>
                                </span>
                            </label>
                            <button type="button" className={styles.deleteButton} onClick={() => setPendingDelete(ownedLocation)} aria-label={`Delete ${ownedLocation.city}, ${ownedLocation.street}`}>
                                <Trash2 size={16} />
                            </button>
                        </div>
                    ))}
                </div>
                {whereToAdd === "shelf" && !userShelves.length && <p className={styles.emptyMessage}>Create a shelf before assigning a location to it.</p>}
                <div className={styles.actions}>
                    <button type="button" className={styles.cancelButton} onClick={() => setCreationMode("choice")}>Back</button>
                    <button type="button" className={styles.saveButton} onClick={() => setIsSaveConfirmationOpen(true)} disabled={!selectedLocationId || (whereToAdd === "shelf" && !userShelves.length)}>Use selected location</button>
                </div>
            </section>
        );
    }

    function updateField(field: "city" | "street" | "houseNum" | "apartmentNum", value: string) {
        setDraftLocation((currentLocation) => ({ ...currentLocation, [field]: value }));
    }

    return (
        <form className={styles.form} onSubmit={handleSubmit}>
            <div className={styles.heading}>
                <div><p className={styles.eyebrow}>Your saved places</p><h2>Add a location</h2></div>
                <button type="button" className={styles.closeButton} onClick={onCancel} aria-label="Close location form"><X size={18} /></button>
            </div>
            {whereToAdd === "shelf" && (
                <label>Which shelf?
                    <select value={shelfId ?? ""} onChange={(event) => setShelfId(event.target.value as ShelfIdBrand)} required>
                        {userShelves.map((shelf) => <option key={shelf.id} value={shelf.id}>{shelf.name}</option>)}
                    </select>
                </label>
            )}
            <div className={styles.twoFields}>
                <label>City<input value={draftLocation.city} onChange={(event) => { updateField("city", event.target.value); setFormError(""); }} placeholder="City" autoComplete="address-level2" required /></label>
                <label>Street<input value={draftLocation.street} onChange={(event) => { updateField("street", event.target.value); setFormError(""); }} placeholder="Street" autoComplete="address-line1" required /></label>
            </div>
            <div className={styles.twoFields}>
                <label>House number <span className={styles.optional}>(optional)</span><input value={draftLocation.houseNum ?? ""} onChange={(event) => updateField("houseNum", event.target.value)} placeholder="House number" /></label>
                <label>Apartment number <span className={styles.optional}>(optional)</span><input value={draftLocation.apartmentNum ?? ""} onChange={(event) => updateField("apartmentNum", event.target.value)} placeholder="Apartment number" /></label>
            </div>
            {formError && <p className={styles.formError} role="alert">{formError}</p>}
            {whereToAdd === "shelf" && !userShelves.length && <p className={styles.emptyMessage}>Create a shelf before assigning a location to it.</p>}
            <div className={styles.actions}>
                {actionType === "select" && <button type="button" className={styles.cancelButton} onClick={() => setCreationMode("choice")}>Back</button>}
                <button type="button" className={styles.cancelButton} onClick={onCancel}>Cancel</button>
                <button type="submit" className={styles.saveButton} disabled={whereToAdd === "shelf" && !userShelves.length}>Add location</button>
            </div>
        </form>
    );
}
