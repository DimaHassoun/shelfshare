import { useSelector } from "react-redux";
import type { Book } from "../../types/book.ts";
import type { user } from "../../types/users.ts";
import type { UserIdBrand } from "../../types/brand.ts";
import type { Shelf } from "../../types/shelf.ts";
import styles from "./ComponentLibraryPage.module.css"
import ShelfRow from "../../components/ShelfRow/ShelfRow.tsx";
import { useNavigate } from 'react-router-dom';
import {  getUserInfoById } from "../../Store/sliceUsers.ts";
import { ArrowRight, Check, MapPin, Store } from "lucide-react";

type Props = {
    UserId?: UserIdBrand;
    username?: string;
}
type ShelfAndItsBooks = {
    shelf: Shelf;
    Books: Book[];
};

export default function ComponentLibraryPage({ UserId: requestedUserId, username }: Props) {
    const CurrentLogedInUser = '1' as UserIdBrand;
    const profile = useSelector((state: any) => getUserInfoById(state.users, CurrentLogedInUser)) as user;
    const bio = profile?.bio ?? "No bio available.";
    const navigate = useNavigate();

    const entriesUsers = useSelector((state: any) => state.users.mockUsers);
    const entriesShelves = useSelector((state: any) => state.shelfs.mockShelves);
    const entriesLinkBookSelf = useSelector((state: any) => state.linkBookSelf.mockBookShelf);
    const entriesBooks = useSelector((state: any) => state.books.mockBooks);
    const requestedUser = username ? entriesUsers.find((entry: user) => entry.username === username) : undefined;
    const UserId = requestedUser?.id ?? requestedUserId ?? CurrentLogedInUser;
    const currentUser = entriesUsers.find((entry: user) => entry.id === UserId);
    const UserName = currentUser?.Fname ?? "Reader";

    const shelvesAndBooks: ShelfAndItsBooks[] = entriesShelves.map((shelf: Shelf) => ({
        shelf,
        Books: entriesBooks.filter((book: Book) =>
            entriesLinkBookSelf.some(
                (bs: { shelfId: string; bookId: string }) =>
                    bs.shelfId === shelf.id && bs.bookId === book.id
            )
        ),
    }));

    const ThisUserShelf = shelvesAndBooks.filter((i) => i.shelf.ownerId === UserId);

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
                        {currentUser.isOpenLibrary && currentUser.sharesAddress && currentUser.Address && <button type="button">See address <ArrowRight size={15} /></button>}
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
                            <button className={styles.primaryButton} >
                                Add a book
                            </button>
                            <span>
                                {entriesBooks.find((i: Book) => i.ownerId === UserId).length} Number of books posted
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
                <form onSubmit={(event) => event.preventDefault()}>{/* // change it later to a function that will create a new shelf and add it to the state */}
                    <label>
                        Make a new shelf
                        <input type="Text"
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
                    <ShelfRow key={bs.shelf.id} books={bs.Books} bookshelf={bs.shelf} UserId={UserId} FullVisible={false} />
                ))}

                {ThisUserShelf.length === 0 && (
                    <div className={styles.libraryEmpty}>

                        <h2>Build your first shelf</h2>
                        <p>
                            Create a shelf, then add a photo of a real book you're
                            ready to share.
                        </p>
                    </div>
                )}
            </div>
        </div>
    )
}
