import { useDispatch, useSelector } from "react-redux";
import { useState } from "react";
import type { Book } from "../../types/book.ts";
import type { UserIdBrand } from "../../types/brand.ts";
import styles from "./ComponentLibraryPage.module.css"
import ShelfRow from "../../components/ShelfRow/ShelfRow.tsx";
import { useNavigate, useParams } from 'react-router-dom';
import { getUserInfoById, selectUserByUsername } from "../../Store/sliceUsers.ts";
import { ArrowRight, Check, MapPin, Store } from "lucide-react";
import {  selectAllBooksByUserId, selectBookCountByUserID } from "../../Store/sliceBook.ts";
import { selectShelvesWithBooksByUserId } from "../../Store/sliceBookShelf.ts";
import AddOrEditBook from "../../components/AddOrEditBook/AddOrEditBook.tsx";
import AddOrEditShelf from "../../components/AddOrEditShelf/AddOrEditShelf.tsx";
import { addShelf, selectShelvesByUserId } from "../../Store/sliceShelf.ts";
import useBookHook from "../../hooks/useBookHook.ts"
type Props = {
    UserId?: UserIdBrand;
    username?: string;
}
export default function ComponentLibraryPage({ UserId: requestedUserId, username: providedUsername }: Props) {
    const CurrentLogedInUser = '1' as UserIdBrand;
    const dispatch = useDispatch();
    const [isAddBookOpen, setIsAddBookOpen] = useState(false);
    const [isAddingShelf, setIsAddingShelf] = useState(false);
    const [newShelfName, setNewShelfName] = useState("");
    const { username: routeUsername } = useParams();
    const username = providedUsername ?? routeUsername;
    const navigate = useNavigate();

    const requestedUser = useSelector((state: any) => selectUserByUsername(state.users, username));
    const UserId = requestedUser?.id ?? requestedUserId ?? CurrentLogedInUser;
    const currentUser = useSelector((state: any) => getUserInfoById(state.users, UserId));
    const bio = currentUser?.bio ?? "No bio available.";
    const UserName = currentUser?.Fname ?? "Reader";
    const ThisUserShelf = useSelector((state: any) => selectShelvesWithBooksByUserId(state, UserId));
    const ownShelves = useSelector((state: any) => selectShelvesByUserId(state, CurrentLogedInUser));
    const ownBooks = useSelector((state: any) => selectAllBooksByUserId(state, CurrentLogedInUser));
    const userBookCount = useSelector((state: any) => selectBookCountByUserID(state, UserId));

   //use costum hook to add book
    const { saveNewBook } = useBookHook({ currentOwnerId: CurrentLogedInUser });

    function callSaveNewBookHook(book: Book, shelfId?: import("../../types/brand.ts").ShelfIdBrand) {
        if (!shelfId) return;
        saveNewBook(book,shelfId);
        setIsAddBookOpen(false);
    }

    function saveNewShelf(name: string) {
        const trimmedName = name.trim();
        if (!trimmedName) return;
        dispatch(addShelf({ id: `shelf-${Date.now()}` as import("../../types/brand.ts").ShelfIdBrand, name: trimmedName, ownerId: CurrentLogedInUser }));
        setNewShelfName("");
        setIsAddingShelf(false);
    }

    return (
        <div className={styles.libraryPage}>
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
                                <span><MapPin size={15} /> {currentUser.sharesAddress && currentUser.Address ? currentUser.Address : "Location kept private"}</span>
                                {currentUser.sharesAddress && <span className={styles.publicAddress}><Check size={13} /> Address shared publicly</span>}
                            </div>
                        </div>
                    </div>
                    <aside className={styles.openLibraryNote}>
                        <Store size={19} />
                        <strong>{currentUser.isOpenLibrary ? "This is an open library" : "This library is currently closed"}</strong>
                        <p>{currentUser.isOpenLibrary ? "Visitors are welcome to collect free books in person." : "Contact the owner before arranging a visit."}</p>
                        {currentUser.isOpenLibrary && currentUser.sharesAddress && currentUser.Address && <button type="button" onClick={() => navigate("/profile/" + currentUser.username)}>See address <ArrowRight size={15} /></button>}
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
                            <button className={styles.primaryButton} onClick={() => setIsAddBookOpen(true)}>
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

                {/**Add Search */}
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
            
            {isAddBookOpen && <div className={styles.bookModalBackdrop} role="presentation">
                <section className={styles.bookModal} role="dialog" aria-modal="true">
                    <AddOrEditBook ownerId={CurrentLogedInUser} shelves={ownShelves} ownedBooks={ownBooks} onSave={callSaveNewBookHook} onCancel={() => setIsAddBookOpen(false)} />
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
