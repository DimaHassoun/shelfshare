//imports
import type { FormEvent } from "react";
//types
import type { NewLocation } from "../../types/location.ts";
//styles
import styles from "./AddEditLocation.module.css";

type Props = {
  draft: NewLocation;
  error: string;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onFieldChange: (field: "city" | "street" | "houseNum" | "apartmentNum", value: string) => void;
  onBack: () => void;
  onCancel: () => void;
};

/** Collects an address for the user's saved locations;*/
export default function LocationForm({
  draft,
  error,
  onSubmit,
  onFieldChange,
  onBack,
  onCancel,
}: Props) {
  return (
    <form className={styles.form} onSubmit={onSubmit}>
      <div className={styles.heading}>
        <div><p className={styles.eyebrow}>Your saved places</p><h2>Add a location</h2></div>
      </div>
      <div className={styles.twoFields}>
        <label>City<input value={draft.city} onChange={(event) => onFieldChange("city", event.target.value)} placeholder="City" autoComplete="address-level2" maxLength={50} required /></label>
        <label>Street<input value={draft.street} onChange={(event) => onFieldChange("street", event.target.value)} placeholder="Street" autoComplete="address-line1" maxLength={100} required /></label>
      </div>
      <div className={styles.twoFields}>
        <label>House number <span className={styles.optional}>(optional)</span><input value={draft.houseNum ?? ""} maxLength={10} onChange={(event) => onFieldChange("houseNum", event.target.value)} placeholder="House number" /></label>
        <label>Apartment number <span className={styles.optional}>(optional)</span><input value={draft.apartmentNum ?? ""} maxLength={10} onChange={(event) => onFieldChange("apartmentNum", event.target.value)} placeholder="Apartment number" /></label>
      </div>
      {error && <p className={styles.formError} role="alert">{error}</p>}
      <div className={styles.actions}>
        <button type="button" className={styles.cancelButton} onClick={onBack}>Back</button>
        <button type="button" className={styles.cancelButton} onClick={onCancel}>Cancel</button>
        <button type="submit" className={styles.saveButton}>Add location</button>
      </div>
    </form>
  );
}
