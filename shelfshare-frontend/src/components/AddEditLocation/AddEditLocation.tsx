//imports
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { X } from "lucide-react";
//types
import type { Location, LocationDraft } from "../../types/location.ts";
import { MAX_LOCATIONS } from "../../types/location.ts";
import type { LocationIdBrand } from "../../types/brand.ts";
import type { LocationRequestDto } from "../../api/dto.ts";
//store
import { useAppDispatch, useAppSelector } from "../../Store/hooks.ts";
import { createLocation, deleteLocation, editLocation, loadLocations, selectLocations } from "../../Store/sliceLocation.ts";
import { loadCities, selectCities } from "../../Store/sliceCities.ts";
//utils
import { getUiErrorMessage } from "../../api/http.ts";
import { notifyToast } from "../../utils/toastEvents.ts";
import { buildCityOptions, findCityOption } from "../../utils/cityOptions.ts";
import useViewHeadingFocus from "../../hooks/useViewHeadingFocus.ts";
//other components
import ConfirmationMessage from "../ConfirmationMessage/ConfirmationMessage.tsx";
import LocationForm from "./LocationForm.tsx";
import LocationPicker from "./LocationPicker.tsx";
//styles
import styles from "./AddEditLocation.module.css";

/** onSave receives the location whose location should become public. */
type Props = {
  onSave: (locationId: LocationIdBrand) => void;
  onCancel: () => void;
};

type View =
  | { type: "choice" }
  | { type: "existing" }
  | { type: "form"; editing?: Location }
  | { type: "confirm"; location: Location };

const EMPTY_DRAFT: LocationDraft = { cityText: "", street: "", houseNum: "", apartmentNum: "" };

/** Manages the user's saved locations (server) and returns the one chosen for the public profile. */
export default function AddEditLocation({ onSave, onCancel }: Props) {
  const dispatch = useAppDispatch();
  const { items: locations, status: locationsStatus } = useAppSelector(selectLocations);
  const { items: cities, status: citiesStatus } = useAppSelector(selectCities);
  const cityOptions = useMemo(() => buildCityOptions(cities), [cities]);

  const [view, setView] = useState<View>({ type: "choice" });
  const [draft, setDraft] = useState<LocationDraft>(EMPTY_DRAFT);
  const [selectedId, setSelectedId] = useState<LocationIdBrand | null>(null);
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  useViewHeadingFocus(view.type);
  useEffect(() => {
    if (locationsStatus === "idle") void dispatch(loadLocations());
  }, [locationsStatus, dispatch]);
  useEffect(() => {
    if (citiesStatus === "idle") void dispatch(loadCities());
  }, [citiesStatus, dispatch]);

  const isFull = locations.length >= MAX_LOCATIONS;

  function openCreate() {
    setDraft(EMPTY_DRAFT);
    setFormError("");
    setView({ type: "form" });
  }

  function openEdit(location: Location) {
    const option = cityOptions.find((o) => o.code === location.city.code);
    setDraft({
      cityText: option?.label ?? "",
      street: location.street ?? "",
      houseNum: location.houseNum ?? "",
      apartmentNum: location.apartmentNum ?? "",
    });
    setFormError("");
    setView({ type: "form", editing: location });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving || view.type !== "form") return;
    const editing = view.editing;

    const city = findCityOption(cityOptions, draft.cityText);
    if (!city) return setFormError("Pick a city from the list.");
    const street = draft.street.trim();
    const houseNum = draft.houseNum.trim();
    const apartmentNum = draft.apartmentNum.trim();
    if (!street && (houseNum || apartmentNum)) {
      return setFormError("Enter a street when you add a house or apartment number.");
    }

    const body: LocationRequestDto = {
      cityCode: city.code,
      street: street || undefined,
      houseNum: houseNum || undefined,
      apartmentNum: apartmentNum || undefined,
    };

    setFormError("");
    setIsSaving(true);
    try {
      if (editing) {
        await dispatch(editLocation({ id: editing.id, request: body })).unwrap();
        notifyToast("Location updated.");
        setView({ type: "existing" });
      } else {
        const created = await dispatch(createLocation(body)).unwrap();
        notifyToast("Location added.");
        onSave(created.id);
      }
    } catch (error) {
      setFormError(getUiErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  async function confirmDelete() {
    if (view.type !== "confirm") return;
    const id = view.location.id;
    try {
      await dispatch(deleteLocation({ id })).unwrap();
      if (selectedId === id) setSelectedId(null);
      notifyToast("Location deleted.");
    } catch (error) {
      notifyToast(getUiErrorMessage(error), "error");
    }
    setView({ type: "existing" });
  }

  if (view.type === "confirm") {
    return (
      <ConfirmationMessage
        variant="danger"
        message="Delete this location?"
        confirmationMessage="It will be removed, and your location stops being shared if this was the shared one."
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
          <div><p className={styles.eyebrow}>Location</p><h2 data-view-heading tabIndex={-1}>Choose a location</h2></div>
          <button type="button" className={styles.closeButton} onClick={onCancel} aria-label="Close location form"><X size={18} /></button>
        </div>
        <button type="button" className={styles.saveButton} onClick={() => setView({ type: "existing" })} disabled={!locations.length}>
          Use an existing location
        </button>
        {!locations.length && (
          <p className={styles.emptyMessage}>
            {locationsStatus === "loading" || locationsStatus === "idle"
              ? "Loading your locations…"
              : "You do not have any saved locations yet."}
          </p>
        )}
        <button type="button" className={styles.secondaryButton} onClick={openCreate} disabled={isFull}>
          Add a new location
        </button>
        {isFull && (
          <p className={styles.emptyMessage}>
            You can save at most {MAX_LOCATIONS} locations. Edit or delete one to add another.
          </p>
        )}
        <button type="button" className={styles.cancelButton} onClick={onCancel}>Cancel</button>
      </section>
    );
  }

  if (view.type === "existing") {
    return (
      <LocationPicker
        locations={locations}
        selectedLocationId={selectedId}
        onSelect={setSelectedId}
        onEdit={openEdit}
        onDelete={(location) => setView({ type: "confirm", location })}
        onBack={() => setView({ type: "choice" })}
        onUse={() => { if (selectedId) onSave(selectedId); }}
        onCancel={onCancel}
      />
    );
  }

  return (
    <LocationForm
      mode={view.editing ? "edit" : "add"}
      draft={draft}
      cityOptions={cityOptions}
      error={formError}
      isSaving={isSaving}
      onSubmit={handleSubmit}
      onFieldChange={(field, value) => {
        setDraft((current) => ({ ...current, [field]: value }));
        setFormError("");
      }}
      onBack={() => setView(view.editing ? { type: "existing" } : { type: "choice" })}
      onCancel={onCancel}
    />
  );
}