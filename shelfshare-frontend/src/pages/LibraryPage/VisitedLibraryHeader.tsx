import { ArrowRight, Check, MapPin, Store } from "lucide-react";
import type { User } from "../../types/users.ts";
import styles from "./ComponentLibraryPage.module.css";
import { DEFAULT_PROFILE_IMAGE } from "../../constants/images.ts";

type Props = {
  profile: User;
  address: string | null;
  isAddressShared: boolean;
  onSeeAddress: () => void;
};

export default function VisitedLibraryHeader({ profile, address, isAddressShared, onSeeAddress }: Props) {
  const canShowAddress = profile.isOpenLibrary && isAddressShared;

  return (
    <section className={styles.otherLibraryHero}>
      <div className={styles.otherPerson}>
        <img src={profile.image || DEFAULT_PROFILE_IMAGE} alt={`${profile.Fname} ${profile.Lname}`} />
        <div>
          <p className={styles.eyebrow}>@{profile.username}</p>
          <h1 className={styles.heading}>{profile.Fname} {profile.Lname}<br /><em> Library.</em></h1>
          <p className={styles.subtext}>{profile.bio ?? "A reader with a shelf ready to share."} Come say hello if a book calls to you.</p>
          <div className={styles.otherLibraryMeta}>
            <span><MapPin size={15} /> {canShowAddress ? address : "Location kept private"}</span>
            {canShowAddress && <span className={styles.publicAddress}><Check size={13} /> Address shared publicly</span>}
          </div>
        </div>
      </div>
      <aside className={styles.openLibraryNote}>
        <Store size={19} />
        <strong>{profile.isOpenLibrary ? "This is an open library" : "This library is currently closed"}</strong>
        <p>{profile.isOpenLibrary ? "Visitors are welcome to collect free books in person." : "User Library is closed"}</p>
        {canShowAddress && <button type="button" onClick={onSeeAddress}>See address <ArrowRight size={15} /></button>}
      </aside>
    </section>
  );
}
