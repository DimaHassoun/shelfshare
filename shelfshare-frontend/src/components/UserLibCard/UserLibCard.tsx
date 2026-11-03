import { ArrowRight, Ellipsis, MapPin } from "lucide-react";
import type { Book } from "../../types/book.ts";
import type { user } from "../../types/users.ts";
import styles from "./UserLibCard.module.css";
import { useNavigate } from "react-router-dom";

type Props = {
  owner: user;
  books: Book[];
  location?: string;
  onViewLibrary?: () => void;
};

const DEFAULT_BOOK_IMAGE = "/default-book.svg";

export default function UserLibCard({ owner, books, location = "Location not shared", onViewLibrary }: Props) {
    const navigate = useNavigate();
    
  const freeBooks = books.filter((book) => book.status === "free").length;
  return (
    <article className={styles.discoveryCard}>
      <div className={styles.personLine}>
        <img src={owner.image} alt={owner.Fname} />
        <div><h3>{owner.Fname} {owner.Lname}</h3><span>@{owner.username}</span></div>
        <button type="button" aria-label={`More options for ${owner.username}`}><Ellipsis size={18} /></button>
      </div>
      <p>{owner.bio ?? "A reader with a shelf ready to share."}</p>
      <div className={styles.locationLine}><MapPin size={14} /> {location}</div>
      <div className={styles.miniPhotoRow}>
        {books.slice(0, 3).map((book) => <img key={book.id} src={book.photo || DEFAULT_BOOK_IMAGE} alt={`Photo of ${book.title}`} />)}
      </div>
      <div className={styles.discoveryCardBottom}>
        <div><span className={styles.availabilityDot} /> {freeBooks} free {freeBooks === 1 ? "book" : "books"}</div>
          <button type="button" onClick={onViewLibrary ?? (() => navigate(`/library/${owner.username}`))}>View library <ArrowRight size={15} /></button>
      </div>
    </article>
  );
}
