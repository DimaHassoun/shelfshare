import BookCard from "./components/BookCard/BookCard.tsx"
import styles from "./App.module.css";
import { mockBooks } from "./data/mockBooks"
function App() {
  return <>
    <div className={styles.grid}>
      {mockBooks.map((book) => (
        <div >
          <BookCard key={book.id} book={book} />
        </div>
      ))}
    </div>
  </>
}
export default App