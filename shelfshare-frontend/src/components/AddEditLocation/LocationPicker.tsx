import { MapPin, Trash2 } from "lucide-react";
import type { Location } from "../../types/location.ts";
import type { LocationIdBrand } from "../../types/brand.ts";
import { formatAddress } from "../../Store/sliceLocation.ts";
import styles from "./AddEditLocation.module.css";

type Props = {
  locations: Location[];
  selectedLocationId: LocationIdBrand | null;
  onSelect: (locationId: LocationIdBrand) => void;
  onDelete: (location: Location) => void;
  onBack: () => void;
  onUse: () => void;
  onCancel: () => void;
};

/** Selects which saved location is shared from the user's profile. */
export default function LocationPicker({
  locations,
  selectedLocationId,
  onSelect,
  onDelete,
  onBack,
  onUse,
  onCancel,
}: Props) {
  return (
    <section className={styles.form}>
      <div className={styles.heading}>
        <div><p className={styles.eyebrow}>Your saved places</p><h2>Select a location</h2></div>
      </div>
      <div className={styles.locationList}>
        {locations.map((savedLocation) => (
          <div key={savedLocation.locationId} className={`${styles.locationOption} ${selectedLocationId === savedLocation.locationId ? styles.selected : ""}`}>
            <label className={styles.locationChoice}>
              <input
                type="radio"
                name="selectedLocation"
                value={savedLocation.locationId}
                checked={selectedLocationId === savedLocation.locationId}
                onChange={() => onSelect(savedLocation.locationId)}
              />
              <MapPin size={17} />
              <span><strong>{formatAddress(savedLocation) || "Address unavailable"}</strong></span>
            </label>
            <button type="button" className={styles.deleteButton} onClick={() => onDelete(savedLocation)} aria-label={`Delete ${savedLocation.city}, ${savedLocation.street}`}>
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>
      <div className={styles.actions}>
        <button type="button" className={styles.cancelButton} onClick={onBack}>Back</button>
        <button type="button" className={styles.saveButton} onClick={onUse} disabled={!selectedLocationId}>
          Use selected location
        </button>
        <button type="button" className={styles.cancelButton} onClick={onCancel}>Cancel</button>
      </div>
    </section>
  );
}
