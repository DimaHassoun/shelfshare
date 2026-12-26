import { MapPin, Pencil, Trash2 } from "lucide-react";
import type { Location } from "../../types/location.ts";
import type { LocationIdBrand } from "../../types/brand.ts";
import { formatAddress } from "../../Store/sliceLocation.ts";
import styles from "./AddEditLocation.module.css";

type Props = {
  locations: Location[];
  selectedLocationId: LocationIdBrand | null;
  onSelect: (locationId: LocationIdBrand) => void;
  onEdit: (location: Location) => void;
  onDelete: (location: Location) => void;
  onBack: () => void;
  onUse: () => void;
  onCancel: () => void;
};

/** Selects which saved location's city is shared from the user's profile. */
export default function LocationPicker({
  locations, selectedLocationId, onSelect, onEdit, onDelete, onBack, onUse, onCancel,
}: Props) {
  return (
    <section className={styles.form}>
      <div className={styles.heading}>
        <div><p className={styles.eyebrow}>Your saved places</p><h2 data-view-heading tabIndex={-1}>Select a location</h2></div>
      </div>
      {locations.length === 0 && <p className={styles.emptyMessage}>You do not have any saved locations.</p>}
      <div className={styles.locationList} role="group" aria-label="Saved locations">
        {locations.map((saved) => (
          <div key={saved.id} className={`${styles.locationOption} ${selectedLocationId === saved.id ? styles.selected : ""}`}>
            <label className={styles.locationChoice}>
              <input
                type="radio"
                name="selectedLocation"
                value={saved.id}
                checked={selectedLocationId === saved.id}
                onChange={() => onSelect(saved.id)}
              />
              <MapPin size={17} />
              <span><strong>{formatAddress(saved)}</strong></span>
            </label>
            <button type="button" className={styles.editButton} onClick={() => onEdit(saved)}
              aria-label={`Edit ${formatAddress(saved)}`}>
              <Pencil size={16} />
            </button>
            <button type="button" className={styles.deleteButton} onClick={() => onDelete(saved)}
              aria-label={`Delete ${formatAddress(saved)}`}>
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>
      <div className={styles.actions}>
        <button type="button" className={styles.cancelButton} onClick={onBack}>Back</button>
        <button type="button" className={styles.saveButton} onClick={onUse} disabled={!selectedLocationId}>
          Share this city
        </button>
        <button type="button" className={styles.cancelButton} onClick={onCancel}>Cancel</button>
      </div>
    </section>
  );
}