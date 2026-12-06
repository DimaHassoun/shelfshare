import { useSelector } from "react-redux";
import { ArrowLeft, Check, MapPin, Pencil, ShieldCheck, Trash2, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import styles from "./Profile.module.css";
import { updateUser, setPublicLocation, selectUserById } from "../../Store/sliceUsers.ts";
import { selectFullLocation } from "../../Store/sliceLocation.ts";
import type { RootState } from "../../Store/store.ts";
import UpdateUploadImage from "../../components/UpdateOrUploadImage/UpdateUploadImage.tsx";
import AddEditLocation from "../../components/AddEditLocation/AddEditLocation.tsx";
import { useState } from "react";
import Modal from "../../components/Modal/Modal.tsx";
import SharedDetailRow from "../../components/SharedDetailRow/SharedDetailRow.tsx";
import { useAppDispatch, useCurrentUserId } from "../../Store/hooks.ts";
import { notifyToast } from "../../utils/toastEvents.ts";
import { DEFAULT_PROFILE_IMAGE } from "../../constants/images.ts";
import { HAND_OFF_OPTIONS } from "../../constants/handOffOptions.ts";
import { getInstagramHandleError, normalizeInstagramHandle } from "../../types/users.ts";
import { FaInstagram } from "react-icons/fa";

/** Shows the signed-in user's profile and lets them edit profile and sharing settings. */
export default function MyProfile() {
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const userId = useCurrentUserId();


    const profile = useSelector((state: RootState) => selectUserById(state, userId));
    const fullName = profile ? `${profile.Fname} ${profile.Lname}` : "Your profile";
    const bio = profile?.bio ?? "No bio available.";
    
    const [sharesEmailProfile, setSharesEmailProfile] = useState(profile?.sharesEmail ?? false);
    const [preferredHandoff, setPreferredHandoff] = useState(profile?.PreferredHandOff ?? HAND_OFF_OPTIONS[0]);
    const [isOpenLibrary, setIsOpenLibrary] = useState(profile?.isOpenLibrary ?? false);
    const [draftPublicLocationId, setDraftPublicLocationId] = useState(profile?.publicLocationId);
    const [sharesInstagramProfile, setSharesInstagramProfile] = useState(profile?.sharesInstagram ?? false);
    const [instagramHandle, setInstagramHandle] = useState(profile?.instagramHandle ?? "");
    const [isLocationEditorOpen, setIsLocationEditorOpen] = useState(false);
    const sharesAddressProfile = Boolean(draftPublicLocationId);
    const address = useSelector((state: RootState) =>
        draftPublicLocationId ? selectFullLocation(state, draftPublicLocationId, userId) : null,
    );
    function notifyUpdate(updatedItem: string) {
        notifyToast(`${updatedItem} updated successfully.`);
    }

    // Persist the privacy and contact preferences currently selected in the form.
    function savePrivacySettings() {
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
        dispatch(setPublicLocation({
            userId,
            locationId: draftPublicLocationId,
            changes: {
                isOpenLibrary,
                sharesEmail: sharesEmailProfile,
                sharesInstagram: sharesInstagramProfile,
                instagramHandle: handle || undefined,
                PreferredHandOff: preferredHandoff,
            },
        }));
        notifyUpdate("Privacy settings");
    }



    return (
        <main className={styles.profilePage}>
            <button type="button" className={styles.backButton} onClick={() => navigate("/library")}>
                <ArrowLeft size={16} /> Back to my library
            </button>

            <section className={styles.profileLayout}>
                <aside className={styles.profileCard}>
                    <img src={profile?.image || DEFAULT_PROFILE_IMAGE} alt={fullName} />
                    <p className={styles.eyebrow}>Your ShelfShare profile</p>
                    <h1>{fullName}</h1>
                    <span className={styles.handle}>@{profile?.username ?? "reader"}</span>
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
                    <PrivacyRow title="Share my email address" description="Let other readers contact you using your ShelfShare email." value={sharesEmailProfile} onChange={setSharesEmailProfile} />
                    <PrivacyRow
                        title="Share my exact address"
                        description="Choose a saved profile location to share it. Turning this off removes it from your public profile."
                        value={sharesAddressProfile}
                        onChange={(isShared) => {
                            if (!isShared) {
                                setDraftPublicLocationId(undefined);
                            } else if (!draftPublicLocationId) {
                                setIsLocationEditorOpen(true);
                            }
                        }}
                    />
                    <PrivacyRow title="Share my Instagram username" description="Readers can message you on Instagram. No phone number is needed." value={sharesInstagramProfile} onChange={setSharesInstagramProfile} />

                    <SharedDetailRow
                        label={sharesAddressProfile ? "Your address is shared" : "Your address is private"}
                        isShared={sharesAddressProfile}
                        value={address ?? "No address available."}
                        valueLabel="Address"
                        description={sharesAddressProfile ? "Visitors can see your pickup address." : "People can still contact you about a book."}
                        icon={<MapPin size={18} />}
                        action={sharesAddressProfile ? (
                            <button type="button" className={styles.addressEditButton} onClick={() => setIsLocationEditorOpen(true)}>
                                <Pencil size={14} /> Edit
                            </button>
                        ) : undefined}
                    />
                    <SharedDetailRow
                        label={sharesInstagramProfile ? "Your Instagram username is shared" : "Your Instagram username is private"}
                        isShared={sharesInstagramProfile}
                        value={normalizeInstagramHandle(instagramHandle) ? `@${normalizeInstagramHandle(instagramHandle)}` : undefined}
                        valueLabel="Instagram"
                        icon={<FaInstagram />}
                        description={sharesInstagramProfile ? "Visitors can see your Instagram username." : "People can still contact you about a book."}
                    />
                    <SharedDetailRow
                        label={sharesEmailProfile ? "Your email address is shared" : "Your email address is private"}
                        isShared={sharesEmailProfile}
                        value={profile?.mail}
                        valueLabel="Email"
                        description={sharesEmailProfile ? "Visitors can see your email address." : "People can still contact you about a book."}
                    />


                    <div className={styles.contactRow}>
                        <label className={styles.fieldLabel}>Preferred hand-off<select value={preferredHandoff} onChange={(event) => setPreferredHandoff(event.target.value)}>{HAND_OFF_OPTIONS.map((option) => <option key={option}>{option}</option>)}</select></label>
                        <label className={styles.fieldLabel}>Instagram username (not verified)<input value={instagramHandle} onChange={(event) => setInstagramHandle(event.target.value)} maxLength={31} placeholder="your.username" autoComplete="off" /></label>
                    </div>
                    <button type="button" className={styles.primaryButton} onClick={savePrivacySettings}><Check size={17} /> Save privacy settings</button>
                </section>
            </section>
            {isLocationEditorOpen && (
                <Modal onClose={() => setIsLocationEditorOpen(false)} size="large" panelClassName={styles.locationDialog} ariaLabel="Edit profile location">
                    <AddEditLocation
                        onSave={(locationId) => {
                            setDraftPublicLocationId(locationId);
                            setIsLocationEditorOpen(false);
                        }}
                        onLocationDeleted={(locationId) => setDraftPublicLocationId((currentId) =>
                            currentId === locationId ? undefined : currentId,
                        )}
                        onCancel={() => setIsLocationEditorOpen(false)}
                    />
                </Modal>
            )}
        </main>
    );
}

type PrivacyRowProps = {
    title: string;
    description: string;
    value: boolean;
    onChange: (value: boolean) => void;
};

function PrivacyRow({ title, description, value, onChange }: PrivacyRowProps) {
    return (
        <div className={styles.privacyRow}>
            <div><strong>{title}</strong><p>{description}</p></div>
            <button type="button" role="switch" aria-checked={value} className={`${styles.switch} ${value ? styles.on : ""}`} onClick={() => onChange(!value)}><span /></button>
        </div>
    );
}