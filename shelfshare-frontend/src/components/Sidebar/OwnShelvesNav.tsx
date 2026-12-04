import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import { BookOpen, EllipsisVertical } from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../Store/hooks.ts";
import { loadOwnShelves, selectOwnShelves } from "../../Store/sliceOwnShelves.ts";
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
    const { items, status, error } = useAppSelector(selectOwnShelves);
    const [editDelMenu, setEditDelMenu] = useState<{ shelf: ShelfSummary; x: number; y: number } | null>(null);
    const [editingShelf, setEditingShelf] = useState<ShelfSummary | null>(null);
    const [shelfToDelete, setShelfToDelete] = useState<ShelfSummary | null>(null);
    const shelfMenuRef = useClickOutside<HTMLDivElement>(editDelMenu !== null, () => setEditDelMenu(null));

    useEffect(() => {
        if (status === "idle") dispatch(loadOwnShelves());
    }, [status, dispatch]);

    if (status === "idle" || status === "loading") return <p className="brandSubtitle">Loading shelves…</p>;

    function openShelfMenu(event: React.MouseEvent<HTMLButtonElement>, shelf: ShelfSummary) {
        event.preventDefault();
        event.stopPropagation();
        const bounds = event.currentTarget.getBoundingClientRect();
        setEditDelMenu({ shelf, x: bounds.right - 120, y: bounds.bottom });
    }

    function requestShelfDeletion(shelf: ShelfSummary) {
        setEditDelMenu(null);
        if (shelf.bookCount > 0) {
            notifyToast("Remove all books from this shelf before deleting it.", "error");
            return;
        }
        setShelfToDelete(shelf);
    }

    function editShelf(_name: string) {
        if (!editingShelf) return;
        //coming soon
        setEditingShelf(null);
    }

    function deleteShelf(shelf: ShelfSummary) {
        if (shelf.bookCount > 0) {
            notifyToast("Remove all books from this shelf before deleting it.", "error");
            return;
        }
        //coming soon
        setEditDelMenu(null);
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

    if (items.length === 0) return <p>No shelves yet.</p>;

    return (
        <>
            <nav className={styles.shelfLinks} aria-label="Your shelves">
                {items.map((shelf) => (
                    <div key={shelf.id} className={styles.shelfItem}>
                        <NavLink
                            to={`/library/shelf/${encodeURIComponent(shelf.id)}`}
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
                    onConfirm={() => {
                        deleteShelf(shelfToDelete);
                        setShelfToDelete(null);
                    }}
                    onCancel={() => setShelfToDelete(null)}
                />
            )}
        </>
    );
}