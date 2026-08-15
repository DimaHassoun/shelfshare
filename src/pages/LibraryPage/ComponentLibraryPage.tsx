import { useSelector } from "react-redux";
import type { Book } from "../../types/book.ts";
import type { user } from "../../types/users.ts";
import type { UserIdBrand } from "../../types/brand.ts";
import type { Shelf } from "../../types/shelf.ts";
import styles from "./ComponentLibraryPage.module.css"
import ShelfRow from "../../components/ShelfRow/ShelfRow.tsx";
type Props = {
    UserId: UserIdBrand;
}
type ShelfAndItsBooks = {
    shelf: Shelf;
    Books: Book[];
};

export default function ComponentLibraryPage({ UserId }: Props) {
    const entriesUsers = useSelector((state: any) => state.users.mockUsers);
    const entriesShelves = useSelector((state: any) => state.shelfs.mockShelves);
    const entriesLinkBookSelf = useSelector((state: any) => state.linkBookSelf.mockBookShelf);
    const entriesBooks = useSelector((state: any) => state.books.mockBooks);
    const UserName = entriesUsers.find((i: user) => i.id === UserId).Fname;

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
            <section className={styles.libraryHeader}>
                <div>
                    <p className={styles.eyebrow}>
                        {`${UserName} Personal library`}
                    </p>
                    <h1 className={styles.heading}>
                        The shelf I'm
                        <br />
                        <em>sharing</em>
                    </h1>
                    <p className={styles.subtext}>
                        bio
                    </p>
                    <div className={styles.headActions}>
                        <button className={styles.primaryButton} >
                            Add a book
                        </button>
                        <span>
                            {entriesBooks.find((i: Book) => i.ownerId === UserId).length} Number of books posted
                        </span>
                    </div>
                </div>


                <div className={styles.profileCard}>
                    <img
                        src="https://images3.penguinrandomhouse.com/author/2157592"
                        alt={UserName}
                    />
                    <div>
                        <span>Currently browsing as</span>
                        <strong>{UserName}</strong>

                        <button type="button">
                            View profile
                        </button>
                    </div>
                </div>
            </section>
            {/**Add Search */}
            <section className={styles.shelfManagement}>
                <form>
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


            <div className={styles.personalShelves}>
                {ThisUserShelf.map((bs) => (
                    <ShelfRow key={bs.shelf.id} books={bs.Books} bookshelf={bs.shelf} UserId={UserId} />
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
