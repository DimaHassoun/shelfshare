//imports
import { ArrowRight, Ellipsis, MapPin } from "lucide-react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
//types
import type { Book } from "../../types/book.ts";
import type { User } from "../../types/users.ts";
import type { RootState } from "../../Store/store.ts";
import { selectFullLocation } from "../../Store/sliceLocation.ts";
import { DEFAULT_BOOK_IMAGE, DEFAULT_PROFILE_IMAGE } from "../../constants/images.ts";
//styles
import styles from "./UserLibCard.module.css";

// props type definition
type Props = {
  owner: User;
  books: Book[];
  location?: string;
  onViewLibrary?: () => void;
};

export default function UserLibCard({ owner, books, location, onViewLibrary }: Props) {
  const navigate = useNavigate();
  const publicLocation = useSelector((state: RootState) =>
    owner.isOpenLibrary && owner.publicLocationId
      ? selectFullLocation(state, owner.publicLocationId, owner.id)
      : null,
  );
  const displayedLocation = owner.isOpenLibrary
    ? location ?? (owner.publicLocationId ? publicLocation ?? "Location shared" : "Location not shared")
    : "Location not shared";

  const freeBooks = books.filter((book) => book.status === "free").length;
  return (
    <article className={styles.discoveryCard}>
      
      <div className={styles.personLine}>
        {/*Image */}
        <img src={owner.image || DEFAULT_PROFILE_IMAGE} alt={owner.Fname} />
        {/*Username */}
        <div><h3>{owner.Fname} {owner.Lname}</h3><span>@{owner.username}</span></div>
        <button type="button" aria-label={`More options for ${owner.username}`}><Ellipsis size={18} /></button>
      </div>
      {/*Bio */}
      <p>{owner.bio ?? "A reader with a shelf ready to share."}</p>
      {/*Located */}
      <div className={styles.locationLine}><MapPin size={14} /> {displayedLocation}</div>
      {/*Some Books */}
      <div className={styles.miniPhotoRow}>
        {books.slice(0, 3).map((book) => <img key={book.id} src={book.photo || DEFAULT_BOOK_IMAGE} alt={`Photo of ${book.title}`} />)}
      </div>
      {/*Available free books num */}
      <div className={styles.discoveryCardBottom}>
        <div><span className={styles.availabilityDot} /> {freeBooks} free {freeBooks === 1 ? "book" : "books"}</div>
        {/*View User library */}
        <button type="button" onClick={onViewLibrary ?? (() => navigate(`/library/${encodeURIComponent(owner.username) }`))}>View library <ArrowRight size={15} /></button>
      </div>
    </article>
  );
}
