import { useEffect, useState, type MouseEvent } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { BookOpen, EllipsisVertical } from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../Store/hooks.ts";
import { loadOwnShelves, selectOwnShelves, updateOwnShelf, deleteOwnShelf } from "../../Store/sliceOwnShelves.ts";
import { getUiErrorMessage } from "../../api/http.ts";
import AddOrEditShelf from "../AddOrEditShelf/AddOrEditShelf.tsx";
import ConfirmationMessage from "../ConfirmationMessage/ConfirmationMessage.tsx";
import Modal from "../Modal/Modal.tsx";
import { notifyToast } from "../../utils/toastEvents.ts";
import useClickOutside from "../../hooks/useClickOutside.ts";
import styles from "./Sidebar.module.css";
import type { ShelfSummary } from "../../types/shelfSummary.ts";

type Props = {
    onClick?: () => void;
};

export default function OwnShelvesNav({ onClick }: Props) {
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const currentLocation = useLocation();
    const { items, status, error, pending } = useAppSelector(selectOwnShelves);
    const [editDelMenu, setEditDelMenu] = useState<{ shelf: ShelfSummary; x: number; y: number } | null>(null);
    const [editingShelf, setEditingShelf] = useState<ShelfSummary | null>(null);
    const [shelfToDelete, setShelfToDelete] = useState<ShelfSummary | null>(null);
    const shelfMenuRef = useClickOutside<HTMLDivElement>(editDelMenu !== null, () => setEditDelMenu(null));

    // A refresh that failed after an earlier success keeps the old list on screen; say so.
    const refreshWarning = error ? (
        <div className={styles.shelfLinks} role="alert">
            <p className={styles.errorSubtitle}>We couldn't refresh your shelves.</p>
            <button className={styles.TryAgain} type="button" onClick={() => dispatch(loadOwnShelves())}>
                Try again
            </button>
        </div>
    ) : null;

    useEffect(() => {
        if (status === "idle") dispatch(loadOwnShelves());
    }, [status, dispatch]);

    // "loading" only happens on the first load; later refetches keep the list (and open dialogs) in place.
    if (status === "idle" || status === "loading") {
        return <p className={styles.brandSubtitle}>Loading shelves…</p>;
    }

    function openShelfMenu(event: MouseEvent<HTMLButtonElement>, shelf: ShelfSummary) {
        event.preventDefault();
        event.stopPropagation();
        const bounds = event.currentTarget.getBoundingClientRect();
        setEditDelMenu({ shelf, x: bounds.right - 120, y: bounds.bottom });
    }

    function requestShelfDeletion(shelf: ShelfSummary) {
        setEditDelMenu(null);
        // Friendly client check; the server stays the authority (409 SHELF_NOT_EMPTY).
        if (shelf.bookCount > 0) {
            notifyToast("Remove all books from this shelf before deleting it.", "error");
            return;
        }
        setShelfToDelete(shelf);
    }

    /** Rejects with an Error whose message the form shows inline (for example a duplicate name). */
    async function editShelf(name: string) {
        if (!editingShelf) return;
        try {
            await dispatch(updateOwnShelf({ id: editingShelf.id, name })).unwrap();
        } catch (saveError) {
            throw new Error(getUiErrorMessage(saveError), { cause: saveError });
        }
        notifyToast("Shelf name updated successfully.");
        setEditingShelf(null);
    }

    async function confirmDelete() {
        if (!shelfToDelete || pending.delete) return;
        const shelf = shelfToDelete;
        try {
            await dispatch(deleteOwnShelf({ id: shelf.id })).unwrap();
            notifyToast(`Shelf "${shelf.name}" deleted.`);
            // Leave the page of the shelf that no longer exists.
            if (currentLocation.pathname === `/shelves/${encodeURIComponent(shelf.id)}`) {
                navigate("/library");
            }
        } catch (deleteError) {
            notifyToast(getUiErrorMessage(deleteError), "error");
        }
        setShelfToDelete(null);
    }

    if (status === "failed") {
        return (
            <div className={styles.shelfLinks} role="alert">
                <p className={styles.errorSubtitle}>
                    {error?.message ?? "Your shelves couldn't be loaded."}
                </p>
                <button
                    className={styles.TryAgain}
                    type="button"
                    onClick={() => dispatch(loadOwnShelves())}
                >
                    Try again
                </button>
            </div>
        );
    }

    if (items.length === 0) {
        return (
            <>
                {refreshWarning}
                <p className={styles.brandSubtitle}>No shelves yet.</p>
            </>
        );
    }

    return (
        <>
            <nav className={styles.shelfLinks} aria-label="Your shelves">
                {items.map((shelf) => (
                    <div key={shelf.id} className={styles.shelfItem}>
                        <NavLink
                            to={`/shelves/${encodeURIComponent(shelf.id)}`}
                            className={({ isActive }) => `${styles.shelfLink} ${isActive ? styles.shelfActive : ""}`}
                            onClick={onClick}
                            onContextMenu={(event) => {
                                event.preventDefault();
                                event.stopPropagation();
                                setEditDelMenu({ shelf, x: event.clientX, y: event.clientY });
                            }}
                        >
                            <BookOpen size={14} />
                            <span>{shelf.name}</span>
                            <strong>{shelf.bookCount}</strong>
                        </NavLink>
                        <button
                            type="button"
                            className={styles.shelfActionsButton}
                            disabled={pending.update || pending.delete}
                            aria-label={`Edit ${shelf.name} shelf options`}
                            onClick={(event) => openShelfMenu(event, shelf)}
                        >
                            <EllipsisVertical size={18} />
                        </button>
                    </div>
                ))}
            </nav>
            {editDelMenu && (
                <div
                    ref={shelfMenuRef}
                    className={styles.shelfMenu}
                    style={{ left: editDelMenu.x, top: editDelMenu.y }}
                >
                    <button
                        type="button"
                        onClick={() => {
                            setEditingShelf(editDelMenu.shelf);
                            setEditDelMenu(null);
                        }}
                    >
                        Edit
                    </button>
                    <button type="button" onClick={() => requestShelfDeletion(editDelMenu.shelf)}>
                        Delete
                    </button>
                </div>
            )}
            {editingShelf && (
                <Modal
                    onClose={() => setEditingShelf(null)}
                    size="compact"
                    panelClassName={styles.shelfModal}
                    ariaLabel="Edit shelf"
                >
                    <AddOrEditShelf
                        shelf={editingShelf}
                        onSave={editShelf}
                        onCancel={() => setEditingShelf(null)}
                    />
                </Modal>
            )}
            {shelfToDelete && (
                <ConfirmationMessage
                    variant="danger"
                    message={`Delete "${shelfToDelete.name}"?`}
                    confirmationMessage="This shelf must be empty before it can be deleted."
                    confirmLabel="Delete shelf"
                    onConfirm={confirmDelete}
                    onCancel={() => setShelfToDelete(null)}
                />
            )}
        </>
    );
}