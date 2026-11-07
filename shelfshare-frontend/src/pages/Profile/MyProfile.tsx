import { useSelector, useDispatch } from "react-redux";
import { ArrowLeft, Check, MapPin, Pencil, ShieldCheck, Trash2, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { user } from "../../types/users.ts";
import type { UserIdBrand } from "../../types/brand.ts";
import styles from "./Profile.module.css";
import { updateUserImage, updateUser, getUserInfoById } from "../../Store/sliceUsers.ts";
import { selectFullLocation } from "../../Store/sliceLocation.ts";
import type { RootState } from "../../Store/store.ts";
import UpdateUploadImage from "../../components/UpdateOrUploadImage/UpdateUploadImage.tsx";
import AddEditLocation from "../../components/AddEditLocation/AddEditLocation.tsx";
import { useEffect, useState } from "react";
import ToastNoteMessage from "../../components/ToastNoteMessage/ToastNoteMessage.tsx";

const DEFAULT_PROFILE_IMAGE = "/default-profile.svg";

/** Identifies the profile whose details and privacy settings are being edited. */
type Props = {
    profileUserId: UserIdBrand;
};

/** Shows the signed-in user's profile and lets them edit profile and sharing settings. */
export default function MyProfile({ profileUserId: userId }: Props) {
    const navigate = useNavigate();
    const dispatch = useDispatch();


    const profile = useSelector((state: RootState) => getUserInfoById(state.users, userId)) as user;
    const address = useSelector((state: RootState) =>
        profile?.publicLocationId ? selectFullLocation(state, profile.publicLocationId, userId) : null,
    );
    const hasPublicAddress = Boolean(profile?.publicLocationId && address);
    const fullName = profile ? `${profile.Fname} ${profile.Lname}` : "Your profile";
    const bio = profile?.bio ?? "No bio available.";
    const [isProfileEditorOpen, setIsProfileEditorOpen] = useState(false);
    const [draftBio, setDraftBio] = useState(profile?.bio ?? "");
    const [draftImage, setDraftImage] = useState(profile?.image || DEFAULT_PROFILE_IMAGE);
    const [sharesEmailProfile, setSharesEmailProfile] = useState(profile?.sharesEmail ?? false);
    const [preferredHandoff, setPreferredHandoff] = useState(profile?.PreferredHandOff ?? "Meet nearby");
    const [isOpenLibrary, setIsOpenLibrary] = useState(profile?.isOpenLibrary ?? false);
    const [sharesAddressProfile, setSharesAddressProfile] = useState(hasPublicAddress);
    const [sharesWhatsAppProfile, setSharesWhatsAppProfile] = useState(profile?.sharesWhatsApp ?? false);
    const [whatsAppNumber, setWhatsAppNumber] = useState(profile?.whatsAppNumber ?? "");
    const [isImageEditorOpen, setIsImageEditorOpen] = useState(false);
    const [isLocationEditorOpen, setIsLocationEditorOpen] = useState(false);
    const [message, setMessage] = useState("");

    // Automatically dismiss update notifications after three seconds.
    useEffect(() => {
        if (!message) return;
        const timeout = window.setTimeout(() => setMessage(""), 3000);
        return () => window.clearTimeout(timeout);
    }, [message]);

    function notifyUpdate(updatedItem: string) {
        setMessage(`${updatedItem} updated successfully.`);
    }

    // Persist the privacy and contact preferences currently selected in the form.
    function savePrivacySettings() {
        dispatch(updateUser({
            userId,
            changes: {
                isOpenLibrary,
                sharesEmail: sharesEmailProfile,
                publicLocationId: sharesAddressProfile ? profile?.publicLocationId : undefined,
                sharesWhatsApp: sharesWhatsAppProfile,
                whatsAppNumber,
                PreferredHandOff: preferredHandoff,
            },
        }));
        notifyUpdate("Privacy settings");
    }



    return (
        <main className={styles.profilePage}>
            <button type="button" className={styles.backButton} onClick={() => navigate("/")}>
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
                    <PrivacyRow title="Share my exact address" description="Choose a saved profile location to share it. Turning this off removes it from your public profile." value={sharesAddressProfile} onChange={setSharesAddressProfile} />
                    <PrivacyRow title="Share my WhatsApp number" description="Your WhatsApp number stays private. Visitors see your contact option instead." value={sharesWhatsAppProfile} onChange={setSharesWhatsAppProfile} />

                    <div className={`${styles.addressPreview} ${sharesAddressProfile ? styles.public : styles.private}`}>
                        <MapPin size={18} />
                        <div>
                            <strong>{sharesAddressProfile ? "Your address is shared" : "Your address is private"}</strong>
                            <p>{sharesAddressProfile ? "Visitors can see your pickup address." : "People can still contact you about a book."}</p>
                            {sharesAddressProfile && (
                                <div className={styles.addressEditRow}>
                                    <label className={styles.fieldLabel}>Address:<input value={address ?? "No address available."} readOnly /></label>
                                    <button type="button" className={styles.addressEditButton} onClick={() => setIsLocationEditorOpen(true)}>
                                        <Pencil size={14} /> Edit
                                    </button>
                                </div>
                            )}
                        </div>
                        <span>{sharesAddressProfile ? "Shared" : "Private"}</span>
                    </div>

                    <div className={`${styles.addressPreview} ${sharesWhatsAppProfile ? styles.public : styles.private}`}>
                        <div>
                            <strong>{sharesWhatsAppProfile ? "Your WhatsApp number is shared" : "Your WhatsApp number is private"}</strong>
                            <p>{sharesWhatsAppProfile ? "Visitors can see your WhatsApp number." : "People can still contact you about a book."}</p>
                            {sharesWhatsAppProfile === true && whatsAppNumber !== "No WhatsApp number available." && (
                                <label className={styles.fieldLabel}>WhatsApp Number:<input value={whatsAppNumber} onChange={(event) => setWhatsAppNumber(event.target.value)} /></label>
                            )}
                        </div>
                        <span>{sharesWhatsAppProfile ? "Shared" : "Private"}</span>
                    </div>

                    <div className={`${styles.addressPreview} ${sharesEmailProfile ? styles.public : styles.private}`}>
                        <div>
                            <strong>{sharesEmailProfile ? "Your email address is shared" : "Your email address is private"}</strong>
                            <p>{sharesEmailProfile ? "Visitors can see your email address." : "People can still contact you about a book."}</p>
                            {sharesEmailProfile === true && profile?.mail && (
                                <label className={styles.fieldLabel}>Email:<input defaultValue={profile.mail} /></label>
                            )} 
                        </div>
                        <span>{sharesEmailProfile ? "Shared" : "Private"}</span>
                    </div>
                           

                    <div className={styles.contactRow}>
                        <label className={styles.fieldLabel}>Preferred hand-off<select value={preferredHandoff} onChange={(event) => setPreferredHandoff(event.target.value)}><option>No Preference</option><option>Meet nearby</option><option>Pickup from my library</option><option>Message me first</option></select></label>
                    </div>
                    <button type="button" className={styles.primaryButton} onClick={savePrivacySettings}><Check size={17} /> Save privacy settings</button>
                </section>
            </section>
            {isLocationEditorOpen && (
                <div className={styles.editBackdrop} role="presentation">
                    <section className={styles.locationDialog} role="dialog" aria-modal="true" aria-label="Edit profile location">
                        <AddEditLocation
                            actionType="select"
                            whereToAdd="profile"
                            ownerId={userId}
                            onSave={() => {
                                setIsLocationEditorOpen(false);
                                setSharesAddressProfile(true);
                                notifyUpdate("Profile location");
                            }}
                            onCancel={() => setIsLocationEditorOpen(false)}
                        />
                    </section>
                </div>
            )}
            {/* Profile details are edited separately from contact and privacy settings. */}
            {isProfileEditorOpen && <div className={styles.editBackdrop} role="presentation">
                <section className={styles.editDialog} role="dialog" aria-modal="true" aria-labelledby="edit-profile-title">
                    <div className={styles.editHeading}>
                        <div><p className={styles.eyebrow}>Your profile</p><h2 id="edit-profile-title">Edit profile</h2></div>
                        <button type="button" className={styles.closeButton} onClick={() => setIsProfileEditorOpen(false)} aria-label="Close"><X size={18} /></button>
                    </div>
                    <img className={styles.editImagePreview} src={draftImage} alt="Profile preview" />
                    <label className={styles.fieldLabel}>Bio<textarea value={draftBio} onChange={(event) => setDraftBio(event.target.value)} placeholder="Tell readers a little about you" rows={5} /></label>
                    <div className={styles.editActions}>
                        <button type="button" className={styles.quietButton} onClick={() => { setIsProfileEditorOpen(false); setIsImageEditorOpen(true); }}><Pencil size={15} /> Change photo</button>
                        <button type="button" className={styles.deleteButton} onClick={() => setDraftImage(DEFAULT_PROFILE_IMAGE)}><Trash2 size={15} /> Delete photo</button>
                    </div>
                    <div className={styles.dialogActions}>
                        <button type="button" className={styles.cancelButton} onClick={() => setIsProfileEditorOpen(false)}>Cancel</button>
                        <button type="button" className={styles.primaryButton} onClick={() => { dispatch(updateUser({ userId, changes: { bio: draftBio, image: draftImage } })); setIsProfileEditorOpen(false); notifyUpdate("Profile"); }}><Check size={16} /> Save changes</button>
                    </div>
                </section>
            </div>}
            {isImageEditorOpen && <UpdateUploadImage onSave={(image) => { dispatch(updateUserImage({ userId, image })); setIsImageEditorOpen(false); notifyUpdate("Profile image"); }} onCancel={() => setIsImageEditorOpen(false)} />}
            {message && <ToastNoteMessage message={message} onClose={() => setMessage("")} />}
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
