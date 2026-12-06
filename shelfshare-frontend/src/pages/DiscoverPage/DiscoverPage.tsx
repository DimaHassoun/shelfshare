/* *Created By Dima H App BookShelf */
import styles from "./DiscoverPage.module.css"
import { useState } from "react";
import UserLibCard from "../../components/UserLibCard/UserLibCard.tsx";
import { selectDiscoverLibraries } from "../../Store/sliceUsers.ts";
import { useAppSelector } from "../../Store/hooks.ts";
import {
 /*  ArrowRight,
  Compass, */
  Search,
  SlidersHorizontal,
} from "lucide-react";

export default function ComponentDiscover() {
  const [bookSearch, setBookSearch] = useState("");
  const visibleLibraries = useAppSelector((state) => selectDiscoverLibraries(state, bookSearch));
  return (
    <div className={styles.discoverPage}>

      <section className={styles.discoverIntro}>
        <div>
          <h1 className={styles.heading}>
            Someone's shelf
            <br />
            is waiting for you.
          </h1>
          <p className={styles.introText}>
            Browse the books people have actually held, read, and are ready to pass forward.
          </p>
        </div>
        <div className={styles.introBookStack}>
          <div className={`${styles.tinyBook} ${styles.b1}`} />
          <div className={`${styles.tinyBook} ${styles.b2}`} />
          <div className={`${styles.tinyBook} ${styles.b3}`} />
          <div className={`${styles.tinyBook} ${styles.b4}`} />
        </div>
      </section>

      <section className={styles.searchSurface}>

        <div className={styles.searchTop}>
          <div>
            <span className={styles.eyebrow}>
              <Search size={13} /> Search libraries
            </span>
            <h2>Find a story near you</h2>
          </div>
          <button type="button" className={styles.filterToggle}>
            <SlidersHorizontal size={16} /> Filters
          </button>
        </div>


        <div className={styles.filterFlex}>
          <div className={styles.filterControl}>
            <span>Any author</span>
            <input type="text" placeholder="Author Name" />
          </div>

          <div className={styles.filterControl}>
            <span>Any Book</span>
            <input type="search" value={bookSearch} onChange={(event) => setBookSearch(event.target.value)} placeholder="Book Title" aria-label="Search by book title" />
          </div>

          <label className={styles.filterControl}>

            <span>City or neighborhood</span>

            <select>
              <option value="1">l1</option>
              <option value="2">l2</option>
            </select>
          </label>

          <label className={styles.filterControl}>
            <span>Available as</span>
            <select>
              <option value="all">Free or for sale</option>
              <option value="free">Free / giveaway</option>
              <option value="sale">For sale</option>
            </select>
          </label>
        </div>
      </section>

      <section className={styles.recentSection}>
        <div >
          <div>
            <p className={styles.eyebrow}>Just placed on a shelf</p>
            <h2>Fresh from real libraries</h2>
          </div>
          {/* <SeeAllButton /> */}
        </div>
        <div className={styles.featureRail}>

        </div>
      </section>

      <section className={styles.libraryCardsSection}>
        <div >
          <div>
            <p className={styles.eyebrow}>Good neighbors, good shelves</p>
            <h2>Libraries to wander through</h2>
          </div>
        </div>
        <div className={styles.libraryCardGrid}>
          {visibleLibraries.map(({ owner, books }) => <UserLibCard key={owner.id} owner={owner} books={books} />)}
          {!visibleLibraries.length && <div className={styles.noResults}><p>No libraries have a book with that title.</p></div>}
        </div>
      </section>
    </div>
  )
}
