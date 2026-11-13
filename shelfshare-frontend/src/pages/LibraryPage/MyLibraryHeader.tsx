import styles from "./ComponentLibraryPage.module.css";
import { DEFAULT_PROFILE_IMAGE } from "../../constants/images.ts";

type Props = {
  userName: string;
  bio: string;
  bookCount: number;
  image?: string;
  onAddBook: () => void;
  onViewProfile: () => void;
  onCreateShelf: () => void;
};

export default function MyLibraryHeader({
  userName,
  bio,
  bookCount,
  image,
  onAddBook,
  onViewProfile,
  onCreateShelf,
}: Props) {
  return (
    <section className={styles.libraryHeader}>
      <div>
        <p className={styles.eyebrow}>{userName} Personal library</p>
        <h1 className={styles.heading}>The shelves I'm<br /><em>sharing</em></h1>
        <p className={styles.subtext}>{bio}</p>
        <div className={styles.headActions}>
          <button className={styles.primaryButton} onClick={onAddBook}>Add a book</button>
          <span>{bookCount} {bookCount === 1 ? "book" : "books"} posted</span>
        </div>
      </div>
      <div className={styles.profileCard}>
        <img src={image || DEFAULT_PROFILE_IMAGE} alt={userName} />
        <div>
          <span>Currently browsing as</span>
          <strong>{userName}</strong>
          <button type="button" onClick={onViewProfile}>View profile</button>
        </div>
      </div>
      <section className={styles.shelfManagement}>
        <button type="button" onClick={onCreateShelf}>+ Create shelf</button>
      </section>
    </section>
  );
}
