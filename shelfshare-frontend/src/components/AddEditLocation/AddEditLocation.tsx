//imports
//react
import { useState, type FormEvent } from "react";
import { useAppDispatch, useAppSelector } from "../../Store/hooks.ts";
//
import { X } from "lucide-react";
//types
import type { Location, NewLocation } from "../../types/location.ts";
import type { LocationIdBrand } from "../../types/brand.ts";
import { useCurrentUserId } from "../../Store/hooks.ts";
//store
import { addLocation, removeLocation, selectAllLocationOwendByUserId } from "../../Store/sliceLocation.ts";
//utils
import { notifyToast } from "../../utils/toastEvents.ts";
//other component
import ConfirmationMessage from "../ConfirmationMessage/ConfirmationMessage.tsx";
//my component
import LocationForm from "./LocationForm.tsx";
import LocationPicker from "./LocationPicker.tsx";
//styles
import styles from "./AddEditLocation.module.css";

/** Inputs and completion callbacks for managing one user's saved locations. */
type Props = {
  onSave: (locationId?: LocationIdBrand) => void;
  onLocationDeleted?: (locationId: LocationIdBrand) => void;
  onCancel: () => void;
};

/** Screens available in the location picker, editor, and delete-confirmation flow. */
type View =
  | { type: "choice" }
  | { type: "existing" }
  | { type: "form" }
  | { type: "confirm"; location: Location };

/** Manages saved locations and returns a selected location to the profile editor. */
export default function AddEditLocation({ onSave, onLocationDeleted, onCancel }: Props) {
  const ownerId = useCurrentUserId();
  const dispatch = useAppDispatch();
  // Only locations owned by this user are available to share from their profile.
  const ownedLocations = useAppSelector((state) => selectAllLocationOwendByUserId(state, ownerId));

  const [view, setView] = useState<View>({ type: "choice" });

  const [draftLocation, setDraftLocation] = useState<NewLocation>({
    city: "",
    street: "",
    houseNum: "",
    apartmentNum: "",
  });
  const [selectedLocationId, setSelectedLocationId] = useState<LocationIdBrand | null>(null);
  const [formError, setFormError] = useState("");

  /** Validates and saves a new location before returning it to the caller. */
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const city = draftLocation.city.trim();
    const street = draftLocation.street.trim();
    if (!city || !street) {
      setFormError("Enter both a city and a street.");
      return;
    }

    const savedLocation = dispatch(addLocation({
      ...draftLocation,
      ownerId,
      city,
      street,
    }));
    notifyToast("Location added.");
    onSave(savedLocation.payload.locationId);
  }

  /** Deletes the selected saved location and clears it from the profile if it was shared. */
  function confirmDelete() {
    if (view.type !== "confirm") return;
    const locationId = view.location.locationId;
    dispatch(removeLocation(locationId));
    if (selectedLocationId === locationId) setSelectedLocationId(null);
    onLocationDeleted?.(locationId);
    notifyToast("Location deleted.");
    setView({ type: "existing" });
  }

  if (view.type === "confirm") {
    return (
      <ConfirmationMessage
        variant="danger"
        message="Delete this location?"
        confirmationMessage={`This will remove ${view.location.city}, ${view.location.street} and unlink it from your profile if it is currently shared.`}
        confirmLabel="Delete location"
        cancelLabel="Keep location"
        onConfirm={confirmDelete}
        onCancel={() => setView({ type: "existing" })}
      />
    );
  }

  if (view.type === "choice") {
    return (
      <section className={styles.form}>
        <div className={styles.heading}>
          <div><p className={styles.eyebrow}>Location</p><h2>Choose a location</h2></div>
          <button type="button" className={styles.closeButton} onClick={onCancel} aria-label="Close location form"><X size={18} /></button>
        </div>
        <button type="button" className={styles.saveButton} onClick={() => setView({ type: "existing" })} disabled={!ownedLocations.length}>
          Use an existing location
        </button>
        {!ownedLocations.length && <p className={styles.emptyMessage}>You do not have any saved locations yet.</p>}
        <button type="button" className={styles.secondaryButton} onClick={() => setView({ type: "form" })}>Add a new location</button>
        <button type="button" className={styles.cancelButton} onClick={onCancel}>Cancel</button>
      </section>
    );
  }
  // Let the user choose one of their saved locations to share from the profile.
  if (view.type === "existing") {
    return (
      <LocationPicker
        locations={ownedLocations}
        selectedLocationId={selectedLocationId}
        onSelect={setSelectedLocationId}
        onDelete={(savedLocation) => setView({ type: "confirm", location: savedLocation })}
        onBack={() => setView({ type: "choice" })}
        onUse={() => {
          if (!selectedLocationId) return;
          notifyToast("Location selected.");
          onSave(selectedLocationId);
        }}
        onCancel={onCancel}
      />
    );
  }
  // Collect a new saved location before adding it to the user's profile.
  return (
    <LocationForm
      draft={draftLocation}
      error={formError}
      onSubmit={handleSubmit}
      onFieldChange={(field, value) => {
        setDraftLocation((currentLocation) => ({ ...currentLocation, [field]: value }));
        if (field === "city" || field === "street") setFormError("");
      }}
      onBack={() => setView({ type: "choice" })}
      onCancel={onCancel}
    />
  );
}
