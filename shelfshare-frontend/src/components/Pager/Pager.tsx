import { ArrowLeft, ArrowRight } from "lucide-react";

type Props = {
  /** Zero-based. */
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  label: string;
  /** The look belongs to the parent's stylesheet. */
  className?: string;
};

/** Previous / next navigation. Renders nothing when there is only one page. */
export default function Pager({ page, totalPages, onPageChange, label, className }: Props) {
  if (totalPages <= 1) return null;
  return (
    <nav className={className} aria-label={label}>
      <button type="button" aria-label="Previous page" disabled={page <= 0} onClick={() => onPageChange(page - 1)}>
        <ArrowLeft size={16} />
      </button>
      <span>Page {page + 1} of {totalPages}</span>
      <button type="button" aria-label="Next page" disabled={page >= totalPages - 1} onClick={() => onPageChange(page + 1)}>
        <ArrowRight size={16} />
      </button>
    </nav>
  );
}