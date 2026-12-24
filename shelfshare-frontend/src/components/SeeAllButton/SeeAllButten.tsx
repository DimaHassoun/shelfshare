/*Custom link */

//imports
import { ArrowRight } from "lucide-react";
import type { Ref } from "react";
import { Link } from "react-router-dom";
//types
import type { ShelfIdBrand } from "../../types/brand.ts";
//styles
import styles from "./SeeAllButten.module.css";

// props type definition
type Props = {
  shelfId: ShelfIdBrand;
  shelfName: string;
  linkRef?: Ref<HTMLAnchorElement>;
};

export default function SeeAllButton({ shelfId, shelfName, linkRef }: Props) {
  return (
    <Link ref={linkRef} to={`/shelves/${encodeURIComponent(shelfId)}`} className={styles.seeMore}
      aria-label={`See all books on ${shelfName}`}>
      See all <ArrowRight size={16} />
    </Link>
  );
}