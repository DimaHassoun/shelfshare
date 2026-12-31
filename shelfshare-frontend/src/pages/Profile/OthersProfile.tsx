import { useEffect, useState } from "react";
import { ArrowLeft, Globe, MapPin, ShieldCheck } from "lucide-react";
import { Link, Navigate, useParams } from "react-router-dom";
import { FaInstagram } from "react-icons/fa";
import styles from "./Profile.module.css";
import SharedDetailRow from "../../components/SharedDetailRow/SharedDetailRow.tsx";
import { DEFAULT_PROFILE_IMAGE } from "../../constants/images.ts";
import { HANDOFF_LABEL } from "../../constants/handOffOptions.ts";
import { toInstagramUrl } from "../../types/users.ts";
import { fetchPublicUser } from "../../api/publicUserApi.ts";
import { toUiError, type UiError } from "../../api/http.ts";
import type { PublicUserDto } from "../../api/dto.ts";
import { useAppSelector } from "../../Store/hooks.ts";
import { selectAuthUser } from "../../Store/sliceAuth.ts";
import { formatCity, formatFullName } from "../../utils/profileText.ts";
import useAnnounce from "../../hooks/useAnnounce.ts";

type Loaded = { username: string; profile: PublicUserDto | null; error: UiError | null };

/** Another reader's public profile. Only what the server sends is shown; a closed library is a 404. */
export default function OthersProfile() {
    const { username: usernameParam = "" } = useParams();
    const username = usernameParam.toLowerCase();
    const authUser = useAppSelector(selectAuthUser);
    const isSelf = authUser?.username === username;
    // Keyed by username, so the previous reader is never shown while the next one loads.
    const [loaded, setLoaded] = useState<Loaded | null>(null);

    useEffect(() => {
        if (isSelf || !username) return;
        const controller = new AbortController();
        fetchPublicUser(username, controller.signal)
            .then((profile) => setLoaded({ username, profile, error: null }))
            .catch((error: unknown) => {
                if (!controller.signal.aborted) setLoaded({ username, profile: null, error: toUiError(error) });
            });
        return () => controller.abort();
    }, [username, isSelf]);

    useAnnounce(!isSelf && loaded?.username !== username ? "Loading profile…" : "");
    if (isSelf) return <Navigate to="/settings/privacy" replace />;

    const current = loaded?.username === username ? loaded : null;
    const back = (
        <Link to="/discover" className={styles.backButton}>
            <ArrowLeft size={16} /> Back to discover
        </Link>
    );

    if (!current) {
        return <div className={styles.profilePage}>{back}<p>Loading profile…</p></div>;
    }
    if (!current.profile) {
        const notFound = current.error?.kind === "notFound";
        return (
            <div className={styles.profilePage}>
                {back}
                <section role="alert" className={styles.privacyCard}>
                    <h1>{notFound ? "Profile not found" : "Couldn't load this profile"}</h1>
                    <p>{notFound ? "We could not find a reader with that username." : (current.error?.message ?? "Please try again.")}</p>
                </section>
            </div>
        );
    }

    const profile = current.profile;
    const fullName = formatFullName(profile);
    const city = formatCity(profile);
    const streetLine = profile.street
        ? [profile.street, profile.houseNum].filter(Boolean).join(" ")
        : undefined;
    const apartment = profile.street && profile.apartmentNum ? `Apt ${profile.apartmentNum}` : undefined;
    const address = city ? [city, streetLine, apartment].filter(Boolean).join(", ") : undefined;
    const instagram = profile.instagramHandle;
    const handoff = profile.preferredHandoff && profile.preferredHandoff !== "NO_PREFERENCE"
        ? HANDOFF_LABEL[profile.preferredHandoff]
        : undefined;
    const libraryPath = `/users/${encodeURIComponent(profile.username)}`;

    return (
        <div className={styles.profilePage}>
            {back}
            <section className={styles.profileLayout}>
                <aside className={styles.profileCard}>
                    <img src={DEFAULT_PROFILE_IMAGE} alt="" />
                    <p className={styles.eyebrow}>{`${profile.username}'s ShelfShare profile`}</p>
                    <h1 dir="auto">{fullName}</h1>
                    <span className={styles.handle}>@{profile.username}</span>
                    <p dir="auto">{profile.bio ?? "No bio available."}</p>
                    <Link to={libraryPath} className={styles.backButton}>
                        View library
                    </Link>
                </aside>

                <section className={styles.privacyCard}>
                    <div className={styles.privacyTitle}>
                        <div>
                            <p className={styles.eyebrow}><ShieldCheck size={14} /> Library privacy</p>
                            <h2>Take a look.</h2>
                            <p>{`${profile.username}'s preferences`}</p>
                        </div>
                        <ShieldCheck className={styles.privacyShield} size={24} />
                    </div>

                    <SharedDetailRow
                        label="User has an open library"
                        isShared
                        showStatus={false}
                        icon={<Globe size={18} />}
                    />
                    <SharedDetailRow
                        label={address ? "User location is shared" : "User location is private"}
                        isShared={Boolean(address)}
                        description={address ?? "People can still contact the user about a book."}
                        icon={<MapPin size={18} />}
                    />
                    <SharedDetailRow
                        label={instagram ? "User Instagram username is shared" : "User Instagram username is private"}
                        isShared={Boolean(instagram)}
                        value={instagram ? `@${instagram}` : undefined}
                        valueLabel="Instagram (not verified)"
                        description={instagram ? "Visitors can message the user on Instagram." : "People can still contact the user about a book."}
                        action={instagram ? (
                            <a href={toInstagramUrl(instagram)} target="_blank" rel="noopener noreferrer"
                                aria-label={`Open @${instagram} on Instagram`}>Open</a>
                        ) : undefined}
                        icon={<FaInstagram />}
                    />
                    <SharedDetailRow
                        label={handoff ? "User prefers hand-off" : "User does not prefer hand-off"}
                        isShared={Boolean(handoff)}
                        value={handoff}
                        valueLabel="Preferred hand-off"
                        description={handoff ? "Visitors can see the user's preferred hand-off method." : "No preference set."}
                        showStatus={false}
                    />
                </section>
            </section>
        </div>
    );
}