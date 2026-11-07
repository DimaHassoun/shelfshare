import { useSelector } from "react-redux";
import { ArrowLeft, MapPin, ShieldCheck } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import styles from "./Profile.module.css";
import { selectUserByUsername } from "../../Store/sliceUsers.ts";
import { selectFullLocation } from "../../Store/sliceLocation.ts";
import type { RootState } from "../../Store/store.ts";

const DEFAULT_PROFILE_IMAGE = "/default-profile.svg";

/** An optional username override; otherwise the username is read from the route. */
type Props = {
    username?: string;
};

/** Displays another reader's profile and the details they chose to share. */
export default function OthersProfile({ username }: Props) {
    const navigate = useNavigate();
    const routeParams = useParams<{ username: string }>();
    const profileUsername = username ?? routeParams.username;

    // Find the requested reader by the explicit username or route parameter.
    const requestedUser = useSelector((state: RootState) =>
        selectUserByUsername(state.users, profileUsername),
    );
    const address = useSelector((state: RootState) =>
        requestedUser?.publicLocationId ? selectFullLocation(state, requestedUser.publicLocationId, requestedUser.id) : null,
    );


    const fullName = requestedUser ? `${requestedUser.Fname} ${requestedUser.Lname}` : "Your profile";
    const bio = requestedUser?.bio ?? "No bio available.";
    const isProfileEditorOpen = requestedUser?.isOpenLibrary ?? false;
    const sharesEmailProfile = requestedUser?.sharesEmail ?? false;
    const preferredHandoff = requestedUser?.PreferredHandOff ?? "Meet nearby";
    const sharesAddressProfile = Boolean(requestedUser?.publicLocationId && address);
    const sharesWhatsAppProfile = requestedUser?.sharesWhatsApp ?? false;
    const whatsAppNumber = requestedUser?.whatsAppNumber ?? "";

    // Show a dedicated not-found state instead of rendering incomplete profile details.
    if (!requestedUser) {
        return (
            <main className={styles.profilePage}>
                <button type="button" className={styles.backButton} onClick={() => navigate("/discover")}>
                    <ArrowLeft size={16} /> Back to my discover
                </button>
                <section className={styles.privacyCard}>
                    <h1>Profile not found</h1>
                    <p>We could not find a reader with that username.</p>
                </section>
            </main>
        );
    }

    return (
        <main className={styles.profilePage}>
            <button type="button" className={styles.backButton} onClick={() => navigate("/discover")}>
                <ArrowLeft size={16} /> Back to my discover
            </button>

            <section className={styles.profileLayout}>
                <aside className={styles.profileCard}>
                    <img src={requestedUser.image || DEFAULT_PROFILE_IMAGE} alt={fullName} />
                    <p className={styles.eyebrow}>{`${requestedUser.username}'s ShelfShare profile`}</p>
                    <h1>{fullName}</h1>
                    <span className={styles.handle}>@{requestedUser.username ?? "reader"}</span>
                    <p>{bio}</p>

                </aside>

                {/* Only show contact details that the reader has chosen to share. */}
                <section className={styles.privacyCard}>
                    <div className={styles.privacyTitle}>
                        <div>
                            <p className={styles.eyebrow}><ShieldCheck size={14} /> Library privacy</p>
                            <h2>Take a look.</h2>
                            <p>{`${requestedUser?.username ?? "reader"}'s preferences`}</p>
                        </div>
                        <ShieldCheck className={styles.privacyShield} size={24} />
                    </div>

                    <div className={`${styles.addressPreview} ${isProfileEditorOpen ? styles.public : styles.private}`}>
                        <MapPin size={18} />
                        <div>
                            <strong>{isProfileEditorOpen ? "User has an open profile" : "User address is private"}</strong>
                        </div>
                        <span>{isProfileEditorOpen ? "Shared" : "Private"}</span>
                    </div>

                    <div className={`${styles.addressPreview} ${sharesAddressProfile ? styles.public : styles.private}`}>
                        <MapPin size={18} />
                        <div>
                            <strong>{sharesAddressProfile ? "User address is shared" : "User address is private"}</strong>
                            <p>{sharesAddressProfile ? "Visitors can see the user's pickup address." : "People can still contact the user about a book."}</p>
                            {sharesAddressProfile && (
                                <label className={styles.fieldLabel}>Address:<input value={address ?? "No address available."} readOnly /></label>
                            )}
                        </div>
                        <span>{sharesAddressProfile ? "Shared" : "Private"}</span>
                    </div>

                    <div className={`${styles.addressPreview} ${sharesWhatsAppProfile ? styles.public : styles.private}`}>
                        <div>
                            <strong>{sharesWhatsAppProfile ? "User WhatsApp number is shared" : "User WhatsApp number is private"}</strong>
                            <p>{sharesWhatsAppProfile ? "Visitors can see the user's WhatsApp number." : "People can still contact the user about a book."}</p>
                            {sharesWhatsAppProfile === true && whatsAppNumber !== "No WhatsApp number available." && (
                                <label className={styles.fieldLabel}>WhatsApp Number:<input value={whatsAppNumber} /></label>
                            )}
                        </div>
                        <span>{sharesWhatsAppProfile ? "Shared" : "Private"}</span>
                    </div>

                    <div className={`${styles.addressPreview} ${sharesEmailProfile ? styles.public : styles.private}`}>
                        <div>
                            <strong>{sharesEmailProfile ? "User email address is shared" : "User email address is private"}</strong>
                            <p>{sharesEmailProfile ? "Visitors can see the user's email address." : "People can still contact the user about a book."}</p>
                            {sharesEmailProfile === true && requestedUser?.mail && (
                                <label className={styles.fieldLabel}>Email:<input value={requestedUser.mail} /></label>
                            )}
                        </div>
                        <span>{sharesEmailProfile ? "Shared" : "Private"}</span>
                    </div>

                    <div className={`${styles.addressPreview} ${preferredHandoff ? styles.public : styles.private}`}>
                        <div>
                            <strong>{preferredHandoff ? "User prefers hand-off" : "User does not prefer hand-off"}</strong>
                            <p>{preferredHandoff ? "Visitors can see the user's preferred hand-off method." : "People can still contact the user about a book."}</p>
                            {preferredHandoff && (
                                <label className={styles.fieldLabel}>Preferred hand-off:<input value={preferredHandoff} /></label>
                            )}
                        </div>
                    </div>


                </section>
            </section>

        </main >
    );
}
