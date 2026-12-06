import { useSelector } from "react-redux";
import { ArrowLeft, Globe, MapPin, ShieldCheck, Lock } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import styles from "./Profile.module.css";
import { selectUserByUsername } from "../../Store/sliceUsers.ts";
import { selectFullLocation } from "../../Store/sliceLocation.ts";
import type { RootState } from "../../Store/store.ts";
import SharedDetailRow from "../../components/SharedDetailRow/SharedDetailRow.tsx";
import { DEFAULT_PROFILE_IMAGE } from "../../constants/images.ts";
import { toInstagramUrl } from "../../types/users.ts";
import { FaInstagram } from "react-icons/fa";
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
        selectUserByUsername(state, profileUsername),
    );
    const address = useSelector((state: RootState) =>
        requestedUser?.isOpenLibrary && requestedUser.publicLocationId
            ? selectFullLocation(state, requestedUser.publicLocationId, requestedUser.id)
            : null,
    );


    const fullName = requestedUser ? `${requestedUser.Fname} ${requestedUser.Lname}` : "Your profile";
    const bio = requestedUser?.bio ?? "No bio available.";
    const isOpenLibrary = requestedUser?.isOpenLibrary ?? false;
    const sharesEmailProfile = isOpenLibrary && (requestedUser?.sharesEmail ?? false);
    const preferredHandoff = isOpenLibrary ? requestedUser?.PreferredHandOff : undefined;
    const hasPreferredHandoff = Boolean(preferredHandoff && preferredHandoff !== "No Preference");
    const sharesAddressProfile = Boolean(isOpenLibrary && requestedUser?.publicLocationId && address);
    const instagramHandle = isOpenLibrary && requestedUser?.sharesInstagram ? requestedUser.instagramHandle ?? "" : "";
    const sharesInstagramProfile = Boolean(instagramHandle);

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

                    <SharedDetailRow
                        label={isOpenLibrary ? "User has an open library" : "User library is closed"}
                        isShared={isOpenLibrary}
                        showStatus={false}
                         icon={isOpenLibrary ? <Globe size={18} /> : <Lock size={18} />}
                    />
                    <SharedDetailRow
                        label={sharesAddressProfile ? "User address is shared" : "User address is private"}
                        isShared={sharesAddressProfile}
                        value={address ?? "No address available."}
                        valueLabel="Address"
                        description={sharesAddressProfile ? "Visitors can see the user's pickup address." : isOpenLibrary ? "People can still contact the user about a book." : "Private library"}
                        icon={<MapPin size={18} />}
                    />
                    <SharedDetailRow
                        label={sharesInstagramProfile ? "User Instagram username is shared" : "User Instagram username is private"}
                        isShared={sharesInstagramProfile}
                        value={sharesInstagramProfile ? `@${instagramHandle}` : undefined}
                        valueLabel="Instagram (not verified)"
                        description={sharesInstagramProfile ? "Visitors can message the user on Instagram." : isOpenLibrary ? "People can still contact the user about a book." : "Private library"}
                        action={sharesInstagramProfile ? (
                            <a href={toInstagramUrl(instagramHandle)} target="_blank" rel="noopener noreferrer">Open</a>
                        ) : undefined}
                        icon={<FaInstagram />}
                    />
                    <SharedDetailRow
                        label={sharesEmailProfile ? "User email address is shared" : "User email address is private"}
                        isShared={sharesEmailProfile}
                        value={sharesEmailProfile ? requestedUser.mail : undefined}
                        valueLabel="Email"
                        description={sharesEmailProfile ? "Visitors can see the user's email address." : isOpenLibrary ? "People can still contact the user about a book." : "Private library"}
                    />
                    <SharedDetailRow
                        label={hasPreferredHandoff ? "User prefers hand-off" : "User does not prefer hand-off"}
                        isShared={hasPreferredHandoff}
                        value={preferredHandoff}
                        valueLabel="Preferred hand-off"
                        description={hasPreferredHandoff ? "Visitors can see the user's preferred hand-off method." : isOpenLibrary ? "People can still contact the user about a book." : "Private library"}
                        showStatus={false}
                    />


                </section>
            </section>

        </main >
    );
}
