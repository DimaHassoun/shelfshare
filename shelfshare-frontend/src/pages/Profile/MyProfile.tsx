import { useSelector } from "react-redux";
import { ArrowLeft, Check, MapPin, Pencil, ShieldCheck, Trash2, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import styles from "./Profile.module.css";
import { updateUserImage, updateUser, setPublicLocation, selectUserById } from "../../Store/sliceUsers.ts";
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

/** Shows the signed-in user's profile and lets them edit profile and sharing settings. */
export default function MyProfile() {
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const userId = useCurrentUserId();


    const profile = useSelector((state: RootState) => selectUserById(state, userId));
    const fullName = profile ? `${profile.Fname} ${profile.Lname}` : "Your profile";
    const bio = profile?.bio ?? "No bio available.";
    const [isProfileEditorOpen, setIsProfileEditorOpen] = useState(false);
    const [draftBio, setDraftBio] = useState(profile?.bio ?? "");
    const [draftImage, setDraftImage] = useState(profile?.image || DEFAULT_PROFILE_IMAGE);
    const [sharesEmailProfile, setSharesEmailProfile] = useState(profile?.sharesEmail ?? false);
    const [preferredHandoff, setPreferredHandoff] = useState(profile?.PreferredHandOff ?? HAND_OFF_OPTIONS[0]);
    const [isOpenLibrary, setIsOpenLibrary] = useState(profile?.isOpenLibrary ?? false);
    const [draftPublicLocationId, setDraftPublicLocationId] = useState(profile?.publicLocationId);
    const [sharesWhatsAppProfile, setSharesWhatsAppProfile] = useState(profile?.sharesWhatsApp ?? false);
    const [whatsAppNumber, setWhatsAppNumber] = useState(profile?.whatsAppNumber ?? "");
    const [isImageEditorOpen, setIsImageEditorOpen] = useState(false);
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
        dispatch(setPublicLocation({
            userId,
            locationId: draftPublicLocationId,
            changes: {
                isOpenLibrary,
                sharesEmail: sharesEmailProfile,
                sharesWhatsApp: sharesWhatsAppProfile,
                whatsAppNumber,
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
                    <button type="button" className={styles.quietButton} onClick={() => { setDraftBio(profile?.bio ?? ""); setDraftImage(profile?.image || DEFAULT_PROFILE_IMAGE); setIsProfileEditorOpen(true); }}>
                        <Pencil size={15} /> Edit profile
                    </button>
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
                        description="Let people know they can collect books in person."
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
                    <PrivacyRow title="Share my WhatsApp number" description="Your WhatsApp number stays private. Visitors see your contact option instead." value={sharesWhatsAppProfile} onChange={setSharesWhatsAppProfile} />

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
                        label={sharesWhatsAppProfile ? "Your WhatsApp number is shared" : "Your WhatsApp number is private"}
                        isShared={sharesWhatsAppProfile}
                        value={whatsAppNumber.trim() ? whatsAppNumber : undefined}
                        valueLabel="WhatsApp Number"
                        onChange={setWhatsAppNumber}
                        description={sharesWhatsAppProfile ? "Visitors can see your WhatsApp number." : "People can still contact you about a book."}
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
            {/* Profile details are edited separately from contact and privacy settings. */}
            {isProfileEditorOpen && <Modal onClose={() => setIsProfileEditorOpen(false)} size="medium" panelClassName={styles.editDialog} ariaLabelledBy="edit-profile-title">
                    <div className={styles.editHeading}>
                        <div><p className={styles.eyebrow}>Your profile</p><h2 id="edit-profile-title">Edit profile</h2></div>
                        <button type="button" className={styles.closeButton} onClick={() => setIsProfileEditorOpen(false)} aria-label="Close"><X size={18} /></button>
                    </div>
                    <img className={styles.editImagePreview} src={draftImage} alt="Profile preview" />
                    <label className={styles.fieldLabel}>Bio<textarea value={draftBio} onChange={(event) => setDraftBio(event.target.value)} maxLength={500} placeholder="Tell readers a little about you" rows={5} /></label>
                    <div className={styles.editActions}>
                        <button type="button" className={styles.quietButton} onClick={() => { setIsProfileEditorOpen(false); setIsImageEditorOpen(true); }}><Pencil size={15} /> Change photo</button>
                        <button type="button" className={styles.deleteButton} onClick={() => setDraftImage(DEFAULT_PROFILE_IMAGE)}><Trash2 size={15} /> Delete photo</button>
                    </div>
                    <div className={styles.dialogActions}>
                        <button type="button" className={styles.cancelButton} onClick={() => setIsProfileEditorOpen(false)}>Cancel</button>
                        <button type="button" className={styles.primaryButton} onClick={() => { dispatch(updateUser({ userId, changes: { bio: draftBio, image: draftImage } })); setIsProfileEditorOpen(false); notifyUpdate("Profile"); }}><Check size={16} /> Save changes</button>
                    </div>
            </Modal>}
            {isImageEditorOpen && <UpdateUploadImage imageType="profile" onSave={(image) => { dispatch(updateUserImage({ userId, image })); setIsImageEditorOpen(false); notifyUpdate("Profile image"); }} onCancel={() => setIsImageEditorOpen(false)} />}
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