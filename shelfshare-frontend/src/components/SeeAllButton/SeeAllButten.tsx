/*Custom button */

//imports
import {
  ArrowRight,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
//types
import type { ShelfIdBrand } from "../../types/brand.ts";
//styles
import styles from "./SeeAllButten.module.css"

// props type definition
type Props = {
  shelfId: ShelfIdBrand;
};

export default function SeeAllButton({ shelfId }: Props) {
  const navigate = useNavigate();

  return (
     <button type="button" className={styles.seeMore} onClick={() => navigate(`/library/shelf/${shelfId}`)}>
            See all <ArrowRight size={16} />
          </button>
  )
}
