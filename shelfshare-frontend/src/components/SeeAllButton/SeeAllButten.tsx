/*Custom button */

//imports
import {
  ArrowRight,
} from "lucide-react";
import type { Ref } from "react";
import { useNavigate } from "react-router-dom";
//types
import type { ShelfIdBrand } from "../../types/brand.ts";
//styles
import styles from "./SeeAllButten.module.css"

// props type definition
type Props = {
  shelfId: ShelfIdBrand;
  buttonRef?: Ref<HTMLButtonElement>;
};

export default function SeeAllButton({ shelfId, buttonRef }: Props) {
  const navigate = useNavigate();

  return (
     <button ref={buttonRef} type="button" className={styles.seeMore} onClick={() => navigate(`/library/shelf/${encodeURIComponent(shelfId)}`)}>
            See all <ArrowRight size={16} />
          </button>
  )
}
