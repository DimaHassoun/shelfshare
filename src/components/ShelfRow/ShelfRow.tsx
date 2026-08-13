
import BookCard from "../BookCard/BookCard.tsx";
import type { Shelf } from "../../types/shelf.ts"
import type { Book } from "../../types/book";
import type { bookShelf } from "../../types/bookShelf.ts";
import styles from "./ShelfRow.module.css"

type Props = { books: Book[]; bookshelf: Shelf; Me: string ; theRelationship: bookShelf[]; setBookShelfs: (shelfs: bookShelf[]) => void };
export default function ShelfRow({ books, bookshelf, Me, theRelationship, setBookShelfs }: Props) {
    return (
        <section className={styles.section}>
            <div className={styles.heading}>
                <div>
                    <span className={styles.kicker}>
                        {books.length} book{books.length === 1 ? "" : "s"}
                    </span>
                    <h2 className={styles.title}>{bookshelf.name}</h2>
                    <h2 className={styles.title}>{Me === bookshelf.ownerId ? "Me": bookshelf.ownerId}</h2>{/* //we can get username insted of id later */}
                </div>
            </div>
            <div className={styles.grid}>
                {books.length ? (
                    books.map((book) => (
                        <div className={styles.slot} key={book.id}>
                            <BookCard
                                book={book}
                                shelfId={bookshelf.id}
                                Me={Me}
                                theRelationship={theRelationship}
                                setBookShelfs={setBookShelfs}
                            />
                        </div>
                    ))
                ) : (
                    <div className={styles.emptyShelf}>This shelf is waiting for a book.</div>
                )}
            </div>

            <div className={styles.woodShelf}>
                <span />
                <span />
            </div>
        </section>
    )
}
