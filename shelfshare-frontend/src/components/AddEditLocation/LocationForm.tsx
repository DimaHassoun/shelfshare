//imports
import type { FormEvent } from "react";
//types
import type { LocationDraft } from "../../types/location.ts";
import type { CityOption } from "../../utils/cityOptions.ts";
//styles
import styles from "./AddEditLocation.module.css";

type Props = {
  mode: "add" | "edit";
  draft: LocationDraft;
  cityOptions: CityOption[];
  error: string;
  isSaving: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onFieldChange: (field: keyof LocationDraft, value: string) => void;
  onBack: () => void;
  onCancel: () => void;
};

/** City must be picked from the server list; street, house and apartment are optional. */
export default function LocationForm({
  mode, draft, cityOptions, error, isSaving, onSubmit, onFieldChange, onBack, onCancel,
}: Props) {
  return (
    <form className={styles.form} onSubmit={onSubmit}>
      <div className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>Your saved places</p>
          <h2 data-view-heading tabIndex={-1}>{mode === "edit" ? "Edit location" : "Add a location"}</h2>
        </div>
      </div>
      <label>City
        <input
          aria-invalid={error.includes("city") || undefined}
          aria-describedby={error ? "location-error" : undefined}
          list="city-options"
          value={draft.cityText}
          onChange={(event) => onFieldChange("cityText", event.target.value)}
          placeholder="Start typing a city, then pick it from the list"
          autoComplete="off"
          disabled={isSaving}
          required
        />
      </label>
      <datalist id="city-options">
        {cityOptions.map((option) => <option key={option.code} value={option.label} />)}
      </datalist>
      <label>Street <span className={styles.optional}>(optional)</span>
        <input dir="auto" aria-invalid={error.includes("street") || undefined} aria-describedby={error ? "location-error" : undefined} value={draft.street} onChange={(event) => onFieldChange("street", event.target.value)}
          placeholder="Street" autoComplete="address-line1" maxLength={100} disabled={isSaving} />
      </label>
      <div className={styles.twoFields}>
        <label>House number <span className={styles.optional}>(optional)</span>
          <input value={draft.houseNum} maxLength={10} disabled={isSaving}
            onChange={(event) => onFieldChange("houseNum", event.target.value)} placeholder="House number" />
        </label>
        <label>Apartment number <span className={styles.optional}>(optional)</span>
          <input value={draft.apartmentNum} maxLength={10} disabled={isSaving}
            onChange={(event) => onFieldChange("apartmentNum", event.target.value)} placeholder="Apartment number" />
        </label>
      </div>
      {error && <p id="location-error" className={styles.formError} role="alert">{error}</p>}
      <div className={styles.actions}>
        <button type="button" className={styles.cancelButton} onClick={onBack} disabled={isSaving}>Back</button>
        <button type="button" className={styles.cancelButton} onClick={onCancel} disabled={isSaving}>Cancel</button>
        <button type="submit" className={styles.saveButton} disabled={isSaving} aria-busy={isSaving}>
          {isSaving ? "Saving…" : mode === "edit" ? "Save changes" : "Add location"}
        </button>
      </div>
    </form>
  );
}