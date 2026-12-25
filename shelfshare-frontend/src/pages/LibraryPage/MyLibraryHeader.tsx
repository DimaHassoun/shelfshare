import styles from "./ComponentLibraryPage.module.css";
import { DEFAULT_PROFILE_IMAGE } from "../../constants/images.ts";
import { Link } from "react-router-dom";

type Props = {
  userName: string;
  bio: string;
  bookCount: number;
  image?: string;
  onAddBook: () => void;
  onCreateShelf: () => void;
  profilePath: string;
};

export default function MyLibraryHeader({
  userName,
  bio,
  bookCount,
  image,
  onAddBook,
  onCreateShelf,
  profilePath,
}: Props) {
  return (
    <section className={styles.libraryHeader}>
      <div>
        <p className={styles.eyebrow}>{userName} Personal library</p>
        <h1 className={styles.heading}>The shelves I'm<br /><em>sharing</em></h1>
        <p dir="auto" className={styles.subtext}>{bio}</p>
        <div className={styles.headActions}>
          <button className={styles.primaryButton} onClick={onAddBook}>Add a book</button>
          <span>{bookCount} {bookCount === 1 ? "book" : "books"} posted</span>
        </div>
      </div>
      <div className={styles.profileCard}>
        <img src={image || DEFAULT_PROFILE_IMAGE} alt="" />
        <div>
          <span>Currently browsing as</span>
          <strong>{userName}</strong>
          <Link to={profilePath}>View profile</Link>
        </div>
      </div>
      <section className={styles.shelfManagement}>
        <button type="button" onClick={onCreateShelf}>+ Create shelf</button>
      </section>
    </section>
  );
}
