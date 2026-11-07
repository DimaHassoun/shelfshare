//imports
import { useDispatch, useSelector } from "react-redux";
import { useState } from "react";
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, Check, MapPin, Store } from "lucide-react";
//type
import type { UserIdBrand } from "../../types/brand.ts";
//components
import styles from "./ComponentLibraryPage.module.css"
import ShelfRow from "../../components/ShelfRow/ShelfRow.tsx";
import AddOrEditBook from "../../components/AddOrEditBook/AddOrEditBook.tsx";
import AddOrEditShelf from "../../components/AddOrEditShelf/AddOrEditShelf.tsx";
//redux store
import { getUserInfoById, selectUserByUsername } from "../../Store/sliceUsers.ts";
import { selectFullLocation } from "../../Store/sliceLocation.ts";
import type { RootState } from "../../Store/store.ts";
import {   selectBookCountByUserID } from "../../Store/sliceBook.ts";
import { selectShelvesWithBooksByUserId } from "../../Store/sliceBookShelf.ts";
import { addShelf } from "../../Store/sliceShelf.ts";
//hooks
import useAddBookModal from "../../hooks/useAddBookModalHook.ts";

/** Displays the signed-in user's library or another user's public library. */
type Props = {
    /** Optional user ID used when no username is supplied in the route. */
    UserId?: UserIdBrand;
    /** Username of the library owner; takes precedence over the user ID. */
    username?: string;
}

/** Resolves the library owner and renders their profile and shelves. */
export default function ComponentLibraryPage({ UserId: requestedUserId, username: providedUsername }: Props) {
    const CurrentLogedInUser = '1' as UserIdBrand;
    const dispatch = useDispatch();
    const [isAddingShelf, setIsAddingShelf] = useState(false);
    const [newShelfName, setNewShelfName] = useState("");
    const { username: routeUsername } = useParams();
    const username = providedUsername ?? routeUsername;
    const navigate = useNavigate();

    // Resolve the requested profile by username first, then fall back to the supplied ID or signed-in user.
    const requestedUser = useSelector((state: RootState) => selectUserByUsername(state.users, username));
    const UserId = requestedUser?.id ?? requestedUserId ?? CurrentLogedInUser;
    const currentUser = useSelector((state: RootState) => getUserInfoById(state.users, UserId));
    const address = useSelector((state: RootState) =>
        currentUser?.publicLocationId ? selectFullLocation(state, currentUser.publicLocationId, currentUser.id) : null,
    );
    const isAddressShared = Boolean(currentUser?.publicLocationId && address);
    const bio = currentUser?.bio ?? "No bio available.";
    const UserName = currentUser?.Fname ?? "Reader";
    const ThisUserShelf = useSelector((state: RootState) => selectShelvesWithBooksByUserId(state, UserId));
    const userBookCount = useSelector((state: RootState) => selectBookCountByUserID(state, UserId));

    // Manage the add-book dialog and save new or existing books for the signed-in user.
    const { isAddBookOpen, openAddBook, closeAddBook, saveNewBook } =
        useAddBookModal(CurrentLogedInUser);

    // Ignore blank shelf names and reset the form after creating a shelf.
    function saveNewShelf(name: string) {
        const trimmedName = name.trim();
        if (!trimmedName) return;
        dispatch(addShelf({ id: `shelf-${Date.now()}` as import("../../types/brand.ts").ShelfIdBrand, name: trimmedName, ownerId: CurrentLogedInUser }));
        setNewShelfName("");
        setIsAddingShelf(false);
    }

    return (
        <div className={styles.libraryPage}>
            {/* Other users' libraries show public profile and visit information. */}
            {CurrentLogedInUser !== UserId && currentUser ? (
                <section className={styles.otherLibraryHero}>
                    <div className={styles.otherPerson}>
                        <img
                            src={currentUser.image}
                            alt={`${currentUser.Fname} ${currentUser.Lname}`}
                        />
                        <div>
                            <p className={styles.eyebrow}>@{currentUser.username}</p>
                            <h1 className={styles.heading}>{currentUser.Fname} {currentUser.Lname}<br /><em> Library.</em></h1>
                            <p className={styles.subtext}>{currentUser.bio ?? "A reader with a shelf ready to share."} Come say hello if a book calls to you.</p>
                            <div className={styles.otherLibraryMeta}>
                                <span><MapPin size={15} /> {isAddressShared ? address : "Location kept private"}</span>
                                {isAddressShared && <span className={styles.publicAddress}><Check size={13} /> Address shared publicly</span>}
                            </div>
                        </div>
                    </div>
                    <aside className={styles.openLibraryNote}>
                        <Store size={19} />
                        <strong>{currentUser.isOpenLibrary ? "This is an open library" : "This library is currently closed"}</strong>
                        <p>{currentUser.isOpenLibrary ? "Visitors are welcome to collect free books in person." : "Contact the owner before arranging a visit."}</p>
                        {currentUser.isOpenLibrary && isAddressShared && <button type="button" onClick={() => navigate("/profile/" + currentUser.username)}>See address <ArrowRight size={15} /></button>}
                    </aside>
                </section>
            ) : <section className={styles.libraryHeader}>
                <div>
                    <p className={styles.eyebrow}>
                        {`${UserName} Personal library`}
                    </p>
                    <>
                        <h1 className={styles.heading}>
                            The shelves I'm
                            <br />
                            <em>sharing</em>
                        </h1>
                        <p className={styles.subtext}>
                            {bio}
                        </p>

                        <div className={styles.headActions}>
                            <button className={styles.primaryButton} onClick={openAddBook}>
                                Add a book
                            </button>
                            <span>
                                {userBookCount} Number of books posted
                            </span>
                        </div>
                    </>
                </div>


                <div className={styles.profileCard}>
                    <img
                        src={currentUser?.image}
                        alt={UserName}
                    />
                    <div>
                        <span>Currently browsing as</span>
                        <strong>{UserName}</strong>

                        <button type="button" onClick={() => navigate("/profile")}>
                            View profile
                        </button>
                    </div>
                </div>

                {/**Create a shelf for the signed-in user's library. */}
                <section className={styles.shelfManagement}>
                    <form onSubmit={(event) => { event.preventDefault(); setIsAddingShelf(true); }}>
                        <label>
                            Make a new shelf
                            <input
                                type="text"
                                value={newShelfName}
                                onChange={(event) => setNewShelfName(event.target.value)}
                                placeholder="Give it a name"
                            />
                        </label>
                        <button type="submit">
                            + Create shelf
                        </button>
                    </form>
                </section>
            </section>
            }

            {/* Show each shelf with its books, or an onboarding prompt if none exist. */}
            <div className={styles.personalShelves}>
                {ThisUserShelf.map((bs) => (
                    <ShelfRow key={bs.shelf.id} books={bs.Books} bookshelf={bs.shelf} UserId={CurrentLogedInUser} FullVisible={false} />
                ))}

                {!(ThisUserShelf.length) && ThisUserShelf.length === 0 && (
                    <div className={styles.libraryEmpty}>

                        <h2>Build your first shelf</h2>
                        <p>
                            Create a shelf, then add a photo of a real book you're
                            ready to share.
                        </p>
                    </div>
                )}
            </div>
            
            {/* Book and shelf forms are rendered in modal dialogs. */}
            {isAddBookOpen && <div className={styles.bookModalBackdrop} role="presentation">
                <section className={styles.bookModal} role="dialog" aria-modal="true">
                    <AddOrEditBook actionType="add" ownerId={CurrentLogedInUser} onSave={saveNewBook} onCancel={closeAddBook} />
                </section>
            </div>}
            
            {isAddingShelf && <div className={styles.bookModalBackdrop} role="presentation">
                <section className={styles.bookModal} role="dialog" aria-modal="true">
                    <AddOrEditShelf initialName={newShelfName} onSave={saveNewShelf} onCancel={() => setIsAddingShelf(false)} />
                </section>
            </div>}
        </div>
    )
}
