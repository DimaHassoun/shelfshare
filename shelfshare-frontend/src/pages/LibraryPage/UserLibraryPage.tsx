import { useEffect } from "react";
import { Navigate, useParams } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../Store/hooks.ts";
import { selectAuthUser } from "../../Store/sliceAuth.ts";
import {
  loadVisitedLibrary, selectVisitedError, selectVisitedProfile, selectVisitedShelves, selectVisitedStatus,
} from "../../Store/sliceVisitedLibrary.ts";
import VisitedLibraryHeader from "./VisitedLibraryHeader.tsx";
import ShelfList from "./ShelfList.tsx";
import styles from "./ComponentLibraryPage.module.css";
import useAnnounce from "../../hooks/useAnnounce.ts";

export default function UserLibraryPage() {
  const { username: usernameParam = "" } = useParams();
  const username = usernameParam.toLowerCase(); // the server stores usernames in lower case
  const dispatch = useAppDispatch();
  const authUser = useAppSelector(selectAuthUser);
  const isSelf = authUser?.username === username;

  const profile = useAppSelector((state) => selectVisitedProfile(state, username));
  const shelves = useAppSelector((state) => selectVisitedShelves(state, username));
  const status = useAppSelector((state) => selectVisitedStatus(state, username));
  const error = useAppSelector((state) => selectVisitedError(state, username));

  useEffect(() => {
    if (isSelf || !username) return;
    const request = dispatch(loadVisitedLibrary({ username }));
    return () => { request.abort(); };
  }, [dispatch, username, isSelf]);

  useAnnounce(!isSelf && (status === "idle" || status === "loading") ? "Loading library…" : "");
  // Your own library is /library (a closed own library would otherwise answer 404 here).
  if (isSelf) return <Navigate to="/library" replace />;

  if (status === "idle" || status === "loading") {
    return <div className={styles.libraryPage}><p>Loading library…</p></div>;
  }

  if (status === "failed" || !profile) {
    const notFound = error?.kind === "notFound";
    return (
      <div className={styles.libraryPage}>
        <section className={styles.libraryEmpty} role="alert">
          <h1>{notFound ? "Library not found" : "Couldn't load this library"}</h1>
          <p>{notFound ? "We could not find a reader with that username." : (error?.message ?? "Please try again.")}</p>
        </section>
      </div>
    );
  }

  return (
    <div className={styles.libraryPage}>
      <VisitedLibraryHeader profile={profile} />
      <ShelfList shelves={shelves} isLoaded />
    </div>
  );
}