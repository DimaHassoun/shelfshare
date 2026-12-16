//imports
import { ArrowRight, MapPin } from "lucide-react";
import { useNavigate } from "react-router-dom";
//types
import type { UserCardDto } from "../../api/dto.ts";
import { DEFAULT_PROFILE_IMAGE } from "../../constants/images.ts";
//styles
import styles from "./UserLibCard.module.css";

type Props = { card: UserCardDto };

/** One library in Discover. Everything shown comes from the server card; a missing field is absent. */
export default function UserLibCard({ card }: Props) {
  const navigate = useNavigate();
  const fullName = [card.firstName, card.lastName].filter(Boolean).join(" ") || card.username;
  const city = card.cityNameEn
    ? `${card.cityNameEn}${card.cityNameHe ? ` · ${card.cityNameHe}` : ""}`
    : "Location not shared";

  return (
    <article className={styles.discoveryCard}>
      <div className={styles.personLine}>
        <img src={DEFAULT_PROFILE_IMAGE} alt={fullName} />
        <div><h3>{fullName}</h3><span>@{card.username}</span></div>
      </div>
      <p>{card.bio ?? "A reader with a shelf ready to share."}</p>
      <div className={styles.locationLine}><MapPin size={14} /> {city}</div>
      <div className={styles.discoveryCardBottom}>
        <div>
          <span className={styles.availabilityDot} /> {card.freeBookCount} free {card.freeBookCount === 1 ? "book" : "books"}
        </div>
        <button type="button" onClick={() => navigate(`/users/${encodeURIComponent(card.username)}`)}>
          View library <ArrowRight size={15} />
        </button>
      </div>
    </article>
  );
}