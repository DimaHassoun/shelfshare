//imports
import { useEffect, useState } from "react";
import { BookOpen, ChevronRight, EllipsisVertical, LogOut, Plus, Settings } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { NavLink, useNavigate } from "react-router-dom";
//redux store
import { addShelf, removeShelf, selectShelvesByUserId, updateShelf } from "../../Store/sliceShelf.ts";
import { setSidebarCollapsed } from "../../Store/sliceSideBar.ts";
import { selectBookCountByUserID } from "../../Store/sliceBook.ts";
import { selectBookCountsByShelfId } from "../../Store/sliceBookShelf.ts";
import type { RootState } from "../../Store/store.ts";
//other components
import AddOrEditShelf from "../AddOrEditShelf/AddOrEditShelf.tsx";
import ConfirmationMessage from "../ConfirmationMessage/ConfirmationMessage.tsx";
//types
import type { Shelf } from "../../types/shelf.ts";
import type { ShelfIdBrand, UserIdBrand } from "../../types/brand.ts";
import styles from "./Sidebar.module.css";

/** Props used to keep the sidebar's collapsed state in sync with the page layout. */
type Props = {
    isCollapsed: boolean;
};

/** Renders the user's profile, shelf navigation, and shelf-management controls. */
export default function Sidebar({ isCollapsed }: Props) {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    // Per-shelf book totals used beside each shelf name.
    const bookCountsByShelfId = useSelector(selectBookCountsByShelfId);
    // This app currently uses a fixed demo user.
    const currentUser = useSelector((state: RootState) =>
        state.users.mockUsers.find((entry) => entry.id === "1"),
    );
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
    const currentUserId = "1" as UserIdBrand;

    const myShelves = useSelector((state: RootState) => selectShelvesByUserId(state, currentUserId));
    // Total books owned by the user, independent of shelf placement.
    const myBookCount = useSelector((state: RootState) => selectBookCountByUserID(state, currentUserId));

    // Close the shelf options popup when a click reaches the window.
    useEffect(() => {
        function closeEditDelMenu() {
            setEditDelMenu(null);
        }

        window.addEventListener("click", closeEditDelMenu);
        return () => window.removeEventListener("click", closeEditDelMenu);
    }, []);

    /** Collapse the sidebar after navigation on narrow screens. */
    function closeSidebarOnMobile() {
        if (window.matchMedia("(max-width: 680px)").matches) {
            dispatch(setSidebarCollapsed(true));
        }
    }

    /** Add a shelf for the current demo user and close the creation form. */
    function createShelf(name: string) {
        dispatch(addShelf({ id: `shelf-${Date.now()}` as ShelfIdBrand, name, ownerId: currentUserId }));
        setIsAddingShelf(false);
    }

    /** Save the edited shelf name and close its form. */
    function editShelf(name: string) {
        if (!editingShelf) return;
        dispatch(updateShelf({ id: editingShelf.id, name }));
        setEditingShelf(null);
    }

    /** Delete a shelf and return to the library if it was currently open. */
    function deleteShelf(shelf: Shelf) {
        dispatch(removeShelf(shelf.id));
        setEditDelMenu(null);
        if (window.location.pathname === `/library/shelf/${shelf.id}`) navigate("/");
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
                <NavLink to="/profile" className={styles.userSummary} onClick={closeSidebarOnMobile}>
                    <img
                        src={currentUser?.image || "/default-profile.svg"}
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
                                to="/library/shelf/all-books"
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

                <NavLink to="/profile/details" className={styles.updateDetails} onClick={closeSidebarOnMobile}>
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
            {/* Stop clicks inside the popup from reaching the window's dismiss handler. */}
            {editDelMenu && (
                <div
                    className={styles.shelfMenu}
                    style={{ left: editDelMenu.x, top: editDelMenu.y }}
                    onClick={(event) => event.stopPropagation()}
                >
                    <button type="button" onClick={() => { setEditingShelf(editDelMenu.shelf); setEditDelMenu(null); }}>Edit</button>
                    <button type="button" onClick={() => { setShelfToDelete(editDelMenu.shelf); setEditDelMenu(null); }}>Delete</button>
                </div>
            )}

            {(editingShelf || isAddingShelf) && (
                <div className={styles.shelfModalBackdrop} role="presentation">
                    <section className={styles.shelfModal} role="dialog" aria-modal="true">
                        <AddOrEditShelf
                            shelf={editingShelf ?? undefined}
                            onSave={editingShelf ? editShelf : createShelf}
                            onCancel={() => { setEditingShelf(null); setIsAddingShelf(false); }}
                        />
                    </section>
                </div>
            )}

            {shelfToDelete && (
                <ConfirmationMessage
                    actionType="Danger"
                    message={`Delete "${shelfToDelete.name}"?`}
                    confirmationMessage="This shelf and its book links will be removed permanently."
                    confirmLabel="Delete shelf"
                    onConfirm={() => { deleteShelf(shelfToDelete); setShelfToDelete(null); }}
                    onCancel={() => setShelfToDelete(null)}
                />
            )}
        </>
    );
}
