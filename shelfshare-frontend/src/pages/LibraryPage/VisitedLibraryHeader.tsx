import { ArrowRight, MapPin, Store } from "lucide-react";
import { Link } from "react-router-dom";
import type { PublicUserDto } from "../../api/dto.ts";
import styles from "./ComponentLibraryPage.module.css";
import { DEFAULT_PROFILE_IMAGE } from "../../constants/images.ts";

type Props = {
  profile: PublicUserDto;
};

export default function VisitedLibraryHeader({ profile }: Props) {
  const fullName = [profile.firstName, profile.lastName].filter(Boolean).join(" ") || profile.username;

  return (
    <section className={styles.otherLibraryHero}>
      <div className={styles.otherPerson}>
        <img src={DEFAULT_PROFILE_IMAGE} alt=""/>
        <div>
          <p className={styles.eyebrow}>@{profile.username}</p>
          <h1 className={styles.heading}> <bdi>{fullName}</bdi> <br /><em> Library.</em></h1>
          <p className={styles.subtext}><bdi>{profile.bio ?? "A reader with a shelf ready to share."}</bdi> Come say hello if a book calls to you.</p>
          <div className={styles.otherLibraryMeta}>
            <span>
              <MapPin size={15} />{" "}
              {profile.cityNameEn
                ? `${profile.cityNameEn}${profile.cityNameHe ? ` · ${profile.cityNameHe}` : ""}`
                : "Location kept private"}
            </span>
          </div>
        </div>
      </div>
      <aside className={styles.openLibraryNote}>
        <Store size={19} />
        <strong>This is an open library</strong>
        <p>Visitors are welcome to collect free books in person.</p>
        <Link to={`/users/${encodeURIComponent(profile.username)}/profile`}>View profile <ArrowRight size={15} /></Link>
      </aside>
    </section>
  );
}