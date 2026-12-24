import { useEffect, useId, useState } from "react";
import { ArrowLeft, Check, MapPin, Pencil, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { FaInstagram } from "react-icons/fa";
import styles from "./Profile.module.css";
import AddEditLocation from "../../components/AddEditLocation/AddEditLocation.tsx";
import Modal from "../../components/Modal/Modal.tsx";
import SharedDetailRow from "../../components/SharedDetailRow/SharedDetailRow.tsx";
import { useAppDispatch, useAppSelector } from "../../Store/hooks.ts";
import { selectAuthUser } from "../../Store/sliceAuth.ts";
import { clearPublicLocation, formatAddress, loadLocations, selectLocations, setPublicLocation } from "../../Store/sliceLocation.ts";
import { updateUserPrivacy } from "../../Store/sliceUsersPrivacy.ts";
import { notifyToast } from "../../utils/toastEvents.ts";
import { DEFAULT_PROFILE_IMAGE } from "../../constants/images.ts";
import { HAND_OFF_OPTIONS, HANDOFF_LABEL } from "../../constants/handOffOptions.ts";
import { getInstagramHandleError, normalizeInstagramHandle } from "../../types/users.ts";
import type { HandoffMethodDto } from "../../api/dto.ts";
import type { LocationIdBrand } from "../../types/brand.ts";
import { getUiErrorMessage } from "../../api/http.ts";

/** Shows the signed-in user's profile and lets them edit sharing settings. */
export default function MyProfile() {
    const navigate = useNavigate();
    const dispatch = useAppDispatch();

    const authUser = useAppSelector(selectAuthUser);
    const { items: locations, status: locationsStatus } = useAppSelector(selectLocations);
    const fullName = authUser
        ? [authUser.firstName, authUser.lastName].filter(Boolean).join(" ") || authUser.username
        : "Your profile";
    const bio = authUser?.bio ?? "No bio available.";

    const [preferredHandoff, setPreferredHandoff] =
        useState<HandoffMethodDto>(authUser?.preferredHandoff ?? "NO_PREFERENCE");
    const [isOpenLibrary, setIsOpenLibrary] = useState(authUser?.openLibrary ?? false);
    const [sharesInstagramProfile, setSharesInstagramProfile] = useState(authUser?.sharesInstagram ?? false);
    const [instagramHandle, setInstagramHandle] = useState(authUser?.instagramHandle ?? "");
    const [isLocationEditorOpen, setIsLocationEditorOpen] = useState(false);

    useEffect(() => {
        if (locationsStatus === "idle") void dispatch(loadLocations());
    }, [locationsStatus, dispatch]);

    // The public pointer is server state (GET /api/users/me); the owner sees which saved place it is.
    const featuredId = authUser?.featuredAddressId ?? null;
    const featured = locations.find((location) => location.id === featuredId) ?? null;
    const sharesLocation = featuredId !== null;

    async function stopSharingCity() {
        try {
            await dispatch(clearPublicLocation()).unwrap();
            notifyToast("Your city is no longer shared.");
        } catch (error) {
            notifyToast(getUiErrorMessage(error), "error");
        }
    }

    async function shareCityOf(locationId: LocationIdBrand) {
        setIsLocationEditorOpen(false);
        try {
            await dispatch(setPublicLocation({ id: locationId })).unwrap();
            notifyToast("Shared location updated.");
        } catch (error) {
            notifyToast(getUiErrorMessage(error), "error");
        }
    }

    // Persist the privacy and contact preferences currently selected in the form.
    async function savePrivacySettings() {
        const handle = normalizeInstagramHandle(instagramHandle);
        const handleError = getInstagramHandleError(handle);
        if (handleError) {
            notifyToast(handleError, "error");
            return;
        }
        if (sharesInstagramProfile && !handle) {
            notifyToast("Add your Instagram username before sharing it.", "error");
            return;
        }
        setInstagramHandle(handle);
        try {
            await dispatch(updateUserPrivacy({
                openLibrary: isOpenLibrary,
                sharesInstagram: sharesInstagramProfile,
                preferredHandoff,
                instagramHandle: handle || undefined,
            })).unwrap();
            notifyToast("Privacy settings updated successfully.");
        } catch (error) {
            notifyToast(getUiErrorMessage(error), "error");
        }
    }

    return (
        <div className={styles.profilePage}>
            <button type="button" className={styles.backButton} onClick={() => navigate("/library")}>
                <ArrowLeft size={16} /> Back to my library
            </button>

            <section className={styles.profileLayout}>
                <aside className={styles.profileCard}>
                    <img src={DEFAULT_PROFILE_IMAGE} alt={fullName} />
                    <p className={styles.eyebrow}>Your ShelfShare profile</p>
                    <h1>{fullName}</h1>
                    <span className={styles.handle}>@{authUser?.username ?? "reader"}</span>
                    <p>{bio}</p>
                </aside>

                {/* Privacy controls preview which contact details are public before saving. */}
                <section className={styles.privacyCard}>
                    <div className={styles.privacyTitle}>
                        <div>
                            <p className={styles.eyebrow}><ShieldCheck size={14} /> Library privacy</p>
                            <h2>Make your space feel right.</h2>
                            <p>Control what people see before they decide to visit or reach out.</p>
                        </div>
                        <ShieldCheck className={styles.privacyShield} size={24} />
                    </div>

                    <PrivacyRow
                        title="I have an open library"
                        description="Share your library with people."
                        value={isOpenLibrary}
                        onChange={setIsOpenLibrary}
                    />

                    <PrivacyRow
                        title="Share my location"
                        description="Choose one saved location. Its city, street and numbers appear on your profile. Changes apply immediately."
                        value={sharesLocation}
                        onChange={(isShared) => {
                            if (!isShared) void stopSharingCity();
                            else if (!sharesLocation) setIsLocationEditorOpen(true);
                        }}
                    />
                    <PrivacyRow title="Share my Instagram username" description="Readers can message you on Instagram. No phone number is needed." value={sharesInstagramProfile} onChange={setSharesInstagramProfile} />

                    <SharedDetailRow
                        label={sharesLocation ? "Your location is shared" : "Your location is private"}
                        isShared={sharesLocation}
                        value={featured ? formatAddress(featured) : undefined}
                        valueLabel="Location"
                        description={sharesLocation ? "Visitors can see this location." : "No location is shown on your profile."}
                        icon={<MapPin size={18} />}
                        action={sharesLocation ? (
                            <button type="button" className={styles.addressEditButton} onClick={() => setIsLocationEditorOpen(true)}>
                                <Pencil size={14} /> Change
                            </button>
                        ) : undefined}
                    />
                    <SharedDetailRow
                        label={sharesInstagramProfile ? "Your Instagram username is shared" : "Your Instagram username is private"}
                        isShared={sharesInstagramProfile}
                        value={normalizeInstagramHandle(instagramHandle) ? `@${normalizeInstagramHandle(instagramHandle)}` : undefined}
                        valueLabel="Instagram"
                        icon={<FaInstagram />}
                        description={sharesInstagramProfile ? "Visitors can see your Instagram username." : "Private Instagram username."}
                    />

                    <div className={styles.contactRow}>
                        <label className={styles.fieldLabel}>
                            Preferred hand-off
                            <select
                                value={preferredHandoff}
                                onChange={(event) => setPreferredHandoff(event.target.value as HandoffMethodDto)}
                            >
                                {HAND_OFF_OPTIONS.map((option) => (
                                    <option key={option} value={option}>{HANDOFF_LABEL[option]}</option>
                                ))}
                            </select>
                        </label>
                        <label className={styles.fieldLabel}>Instagram username (not verified)<input value={instagramHandle} onChange={(event) => setInstagramHandle(event.target.value)} maxLength={31} placeholder="your.username" autoComplete="off" /></label>
                    </div>
                    <button type="button" className={styles.primaryButton} onClick={savePrivacySettings}><Check size={17} /> Save privacy settings</button>
                </section>
            </section>
            {isLocationEditorOpen && (
                <Modal onClose={() => setIsLocationEditorOpen(false)} size="large" panelClassName={styles.locationDialog} ariaLabel="Choose the location whose city is shared">
                    <AddEditLocation
                        onSave={(locationId) => { void shareCityOf(locationId); }}
                        onCancel={() => setIsLocationEditorOpen(false)}
                    />
                </Modal>
            )}
        </div>
    );
}

type PrivacyRowProps = {
    title: string;
    description: string;
    value: boolean;
    onChange: (value: boolean) => void;
};

function PrivacyRow({ title, description, value, onChange }: PrivacyRowProps) {
    // Unique ids connect the switch to its visible title and description.
    const titleId = useId();
    const descriptionId = useId();

    return (
        <div className={styles.privacyRow}>
            <div>
                <strong id={titleId}>{title}</strong>
                <p id={descriptionId}>{description}</p>
            </div>
            <button type="button" role="switch" aria-checked={value}
                aria-labelledby={titleId} aria-describedby={descriptionId}
                className={`${styles.switch} ${value ? styles.on : ""}`}
                onClick={() => onChange(!value)}>
                <span />
            </button>
        </div>
    );
}