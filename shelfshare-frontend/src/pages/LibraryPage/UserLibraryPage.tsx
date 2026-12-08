import { useSelector } from "react-redux";
import { useParams, useNavigate } from "react-router-dom";
import { selectUserByUsername } from "../../Store/sliceUsers.ts";
import { selectFullLocation } from "../../Store/sliceLocation.ts";
import type { RootState } from "../../Store/store.ts";
import VisitedLibraryHeader from "./VisitedLibraryHeader.tsx";
import ShelfList from "./ShelfList.tsx";
import styles from "./ComponentLibraryPage.module.css";

export default function UserLibraryPage() {
  const { username } = useParams();
  const navigate = useNavigate();
  const user = useSelector((state: RootState) => selectUserByUsername(state, username));
  const address = useSelector((state: RootState) =>
    user?.isOpenLibrary && user.publicLocationId
      ? selectFullLocation(state, user.publicLocationId, user.id)
      : null,
  );
  const isAddressShared = Boolean(user?.isOpenLibrary && user.publicLocationId && address);

  if (!user) {
    return (
      <main className={styles.libraryPage}>
        <section className={styles.libraryEmpty}>
          <h2>Library not found</h2>
          <p>We could not find a reader with that username.</p>
        </section>
      </main>
    );
  }

  return (
    <div className={styles.libraryPage}>
      <VisitedLibraryHeader
        profile={user}
        address={address}
        isAddressShared={isAddressShared}
        onSeeAddress={() => navigate(`/users/${encodeURIComponent(user.username)}/profile`)}
      />
      <ShelfList userId={user.id} isOpenLip={user.isOpenLibrary}/>
    </div>
  );
}
