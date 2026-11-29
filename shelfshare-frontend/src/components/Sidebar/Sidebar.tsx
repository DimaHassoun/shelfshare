//imports
import { useState } from "react";
import { BookOpen, ChevronRight, EllipsisVertical, LogOut, Plus, Settings } from "lucide-react";
import { useAppDispatch, useAppSelector, useCurrentUserId } from "../../Store/hooks.ts";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
//redux store
import {
    createShelf as createShelfThunk,
    deleteShelf as deleteShelfThunk,
    renameShelf,
    selectShelvesByUserId,
} from "../../Store/sliceShelf.ts";
import { setSidebarCollapsed } from "../../Store/sliceSideBar.ts";
import { selectBookCountByUserID } from "../../Store/sliceBook.ts";
import { selectBookCountsByShelfId } from "../../Store/sliceBookShelf.ts";
import { selectUserById } from "../../Store/sliceUsers.ts";
//other components
import AddOrEditShelf from "../AddOrEditShelf/AddOrEditShelf.tsx";
import ConfirmationMessage from "../ConfirmationMessage/ConfirmationMessage.tsx";
import Modal from "../Modal/Modal.tsx";
import { notifyToast } from "../../utils/toastEvents.ts";
import useClickOutside from "../../hooks/useClickOutside.ts";
import { DEFAULT_PROFILE_IMAGE } from "../../constants/images.ts";
import { ALL_BOOKS_SHELF_ID } from "../../constants/shelves.ts";
import { MOBILE_BREAKPOINT } from "../../constants/breakpoints.ts";
//types
import type { Shelf } from "../../types/shelf.ts";
import styles from "./Sidebar.module.css";

/** Props used to keep the sidebar's collapsed state in sync with the page layout. */
type Props = {
    isCollapsed: boolean;
};

/** Renders the user's profile, shelf navigation, and shelf-management controls. */
export default function Sidebar({ isCollapsed }: Props) {
    const navigate = useNavigate();
    const location = useLocation();
    const dispatch = useAppDispatch();
    // Per-shelf book totals used beside each shelf name.
    const bookCountsByShelfId = useAppSelector(selectBookCountsByShelfId);
    const currentUserId = useCurrentUserId();
    // This app currently uses a fixed demo user.
    const currentUser = useAppSelector((state) => selectUserById(state, currentUserId));
    // Controls whether the shelf links are shown.
    const [shelvesOpen, setShelvesOpen] = useState(true);
    // Shelf and screen coordinates for the edit/delete popup.
    const [editDelMenu, setEditDelMenu] = useState<{ shelf: Shelf; x: number; y: number } | null>(null);
    // A non-null shelf opens the edit form for that shelf.
    const [editingShelf, setEditingShelf] = useState<Shelf | null>(null);
    // Opens the form to create a shelf.
    const [isAddingShelf, setIsAddingShelf] = useState(false);
    // A non-null shelf opens its delete confirmation.
    const [shelfToDelete, setShelfToDelete] = useState<Shelf | null>(null);
    const myShelves = useAppSelector((state) => selectShelvesByUserId(state, currentUserId));
    // Total books owned by the user, independent of shelf placement.
    const myBookCount = useAppSelector((state) => selectBookCountByUserID(state, currentUserId));
    const shelfMenuRef = useClickOutside<HTMLDivElement>(editDelMenu !== null, () => setEditDelMenu(null));

    /** Collapse the sidebar after navigation on narrow screens. */
    function closeSidebarOnMobile() {
        if (window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT}px)`).matches) {
            dispatch(setSidebarCollapsed(true));
        }
    }

    /** Add a shelf for the current demo user and close the creation form. */
    function createShelf(name: string) {
        dispatch(createShelfThunk({ name, ownerId: currentUserId }));
        setIsAddingShelf(false);
    }

    /** Save the edited shelf name and close its form. */
    function editShelf(name: string) {
        if (!editingShelf) return;
        dispatch(renameShelf({ id: editingShelf.id, name }));
        setEditingShelf(null);
    }

    /** Delete a shelf and return to the library if it was currently open. */
    function deleteShelf(shelf: Shelf) {
        if ((bookCountsByShelfId[shelf.id] ?? 0) > 0) {
            notifyToast("Remove all books from this shelf before deleting it.", "error");
            return;
        }
        dispatch(deleteShelfThunk(shelf.id));
        notifyToast("Shelf deleted.");
        setEditDelMenu(null);
        if (location.pathname === `/library/shelf/${encodeURIComponent(shelf.id)}`) navigate("/library");
    }

    function requestShelfDeletion(shelf: Shelf) {
        setEditDelMenu(null);
        if ((bookCountsByShelfId[shelf.id] ?? 0) > 0) {
            notifyToast("Remove all books from this shelf before deleting it.", "error");
            return;
        }
        setShelfToDelete(shelf);
    }

    /** Open the shelf options popup next to its trigger button. */
    function openShelfMenu(event: React.MouseEvent<HTMLButtonElement>, shelf: Shelf) {
        event.preventDefault();
        event.stopPropagation();
        const bounds = event.currentTarget.getBoundingClientRect();
        setEditDelMenu({ shelf, x: bounds.right - 120, y: bounds.bottom });
    }

    return (
        <>
            <aside className={`${styles.sidebar} ${isCollapsed ? styles.collapsed : ""}`}>
                <div className={styles.brand}>
                    <div className={styles.logoBox}>
                        <span className={styles.logoInitial}>S</span>
                    </div>
                    <div>
                        <h1 className={styles.brandTitle}>Shelf Share</h1>
                        <p className={styles.brandSubtitle}>Your shelves, your story</p>
                    </div>
                </div>
                <NavLink to={`/profile/${encodeURIComponent(currentUser?.username ?? "")}`} className={styles.userSummary} onClick={closeSidebarOnMobile}>
                    <img
                        src={currentUser?.image || DEFAULT_PROFILE_IMAGE}
                        alt={currentUser ? `${currentUser.Fname} ${currentUser.Lname}` : "Profile"}
                    />
                    <span>
                        <strong>{currentUser ? `${currentUser.Fname} ${currentUser.Lname}` : "Your profile"}</strong>
                        <small>@{currentUser?.username ?? "reader"}</small>
                    </span>
                </NavLink>

                <div className={styles.libraryMenu}>
                    {/* Total books and shelf count for the current user. */}
                    <div className={styles.libraryStats}>
                        <div><strong>{myBookCount}</strong><span>books</span></div>
                        <div><strong>{myShelves.length}</strong><span>shelves</span></div>
                    </div>

                    <button type="button" className={styles.shelvesToggle} onClick={() => setShelvesOpen((open) => !open)}>
                        <span>My shelves</span>
                        <ChevronRight size={13} className={shelvesOpen ? styles.rotated : ""} />
                    </button>

                    {/* Shelf navigation is hidden while the section is collapsed. */}
                    {shelvesOpen && (
                        <div className={styles.shelfLinks}>
                            <NavLink
                                to={`/library/shelf/${ALL_BOOKS_SHELF_ID}`}
                                className={({ isActive }) => `${styles.shelfLink} ${isActive ? styles.shelfActive : ""}`}
                                onClick={closeSidebarOnMobile}
                            >
                                <BookOpen size={14} /><span>All books</span><strong>{myBookCount}</strong>
                            </NavLink>

                            {myShelves.map((shelf: Shelf) => (
                                <div key={shelf.id} className={styles.shelfItem}>
                                    <NavLink
                                        to={`/library/shelf/${shelf.id}`}
                                        className={styles.shelfLink}
                                        onClick={closeSidebarOnMobile}
                                        onContextMenu={(event) => {
                                            event.preventDefault();
                                            event.stopPropagation();
                                            // Right-clicking a shelf opens the same options popup as its action button.
                                            setEditDelMenu({ shelf, x: event.clientX, y: event.clientY });
                                        }}
                                    >
                                        <BookOpen size={14} />
                                        <span>{shelf.name}</span>
                                        <strong>{bookCountsByShelfId[shelf.id] ?? 0}</strong>
                                    </NavLink>
                                    {/* Provides shelf actions on touch-sized layouts. */}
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
                            <button
                                type="button"
                                className={styles.createShelf}
                                onClick={() => {
                                    closeSidebarOnMobile();
                                    setIsAddingShelf(true);
                                }}
                            >
                                <Plus size={14} /><span>Create a shelf...</span>
                            </button>
                        </div>
                    )}
                </div>

                <NavLink to={`/profile/${encodeURIComponent(currentUser?.username ?? "")}/details`} className={styles.updateDetails} onClick={closeSidebarOnMobile}>
                    <Settings size={14} /><span>Update details</span>
                </NavLink>

                <button
                    type="button"
                    className={styles.sidebarLogout}
                    onClick={() => {
                        closeSidebarOnMobile();
                        navigate("/login-signup");
                    }}
                >
                    <LogOut size={14} /><span>Log out</span>
                </button>
            </aside>
            {editDelMenu && (
                <div
                    ref={shelfMenuRef}
                    className={styles.shelfMenu}
                    style={{ left: editDelMenu.x, top: editDelMenu.y }}
                >
                    <button type="button" onClick={() => { setEditingShelf(editDelMenu.shelf); setEditDelMenu(null); }}>Edit</button>
                    <button type="button" onClick={() => requestShelfDeletion(editDelMenu.shelf)}>Delete</button>
                </div>
            )}

            {(editingShelf || isAddingShelf) && (
                <Modal
                    onClose={() => { setEditingShelf(null); setIsAddingShelf(false); }}
                    size="compact"
                    panelClassName={styles.shelfModal}
                    ariaLabel={editingShelf ? "Edit shelf" : "Create a shelf"}
                >
                        <AddOrEditShelf
                            shelf={editingShelf ?? undefined}
                            onSave={editingShelf ? editShelf : createShelf}
                            onCancel={() => { setEditingShelf(null); setIsAddingShelf(false); }}
                        />
                </Modal>
            )}

            {shelfToDelete && (
                <ConfirmationMessage
                    variant="danger"
                    message={`Delete "${shelfToDelete.name}"?`}
                    confirmationMessage="This shelf must be empty before it can be deleted."
                    confirmLabel="Delete shelf"
                    onConfirm={() => { deleteShelf(shelfToDelete); setShelfToDelete(null); }}
                    onCancel={() => setShelfToDelete(null)}
                />
            )}
        </>
    );
}
