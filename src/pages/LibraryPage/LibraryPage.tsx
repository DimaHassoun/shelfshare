
import type { Shelf } from "../../types/shelf";
import type { Book } from "../../types/book";
import styles from "./LibraryPage.module.css";

type Props = {shelfs: Shelf[]; books: Book[];};
export default function LibraryPage(_props: Props ) {

  return (
    <div>
         <section className={styles.header}>

         </section>

    </div>
  )
}
