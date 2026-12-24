//imports
import { NavLink, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { BookOpen, ChevronRight, LogOut, Plus, Settings } from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../Store/hooks.ts";
//redux store
import { setSidebarCollapsed } from "../../Store/sliceSideBar.ts";
import { loadOwnerBookCount, selectOwnerBookCount } from "../../Store/sliceOwnerBooks.ts";
import { selectOwnShelves } from "../../Store/sliceOwnShelves.ts";
import { logoutUser } from "../../Store/sliceAuth.ts";
//hooks
import useCreateShelf from "../../hooks/useCreateShelf.ts";
//other components
import AddOrEditShelf from "../AddOrEditShelf/AddOrEditShelf.tsx";
import Modal from "../Modal/Modal.tsx";
import { DEFAULT_PROFILE_IMAGE } from "../../constants/images.ts";
import { ALL_BOOKS_SHELF_ID } from "../../constants/shelves.ts";
import { MOBILE_BREAKPOINT } from "../../constants/breakpoints.ts";
//types
import styles from "./Sidebar.module.css";
import OwnShelvesNav from "./OwnShelvesNav.tsx";
import { selectAuthUser } from "../../Store/sliceAuth.ts";
/** Props used to keep the sidebar's collapsed state in sync with the page layout. */
type Props = {
    isCollapsed: boolean;
};

/** Renders the user's profile, shelf navigation, and shelf-management controls. */
export default function Sidebar({ isCollapsed }: Props) {
    const dispatch = useAppDispatch();
    // The logged-in account (from the server).
    const authUser = useAppSelector(selectAuthUser);
    const displayName = authUser
        ? `${authUser.firstName ?? ""} ${authUser.lastName ?? ""}`.trim() || authUser.username
        : "Your profile";
    // Controls whether the shelf links are shown.
    const [shelvesOpen, setShelvesOpen] = useState(true);
    // Opens the form to create a shelf.
    const [isAddingShelf, setIsAddingShelf] = useState(false);
    // Shelves come from the server (the real list), not from the mock slice.
    const { items: ownShelves } = useAppSelector(selectOwnShelves);
    // Distinct books owned by the user, whatever shelves they are on (null until the server answered).
    const bookCount = useAppSelector(selectOwnerBookCount);
    const bookCountText = bookCount === null ? "…" : String(bookCount);
    const navigate = useNavigate();
    // One tiny request (size=1, only "total" is used). Later changes refresh it from the thunks that add or delete books.
    useEffect(() => {
        if (authUser?.id) void dispatch(loadOwnerBookCount());
    }, [dispatch, authUser?.id]);

    /** Collapse the sidebar after navigation on narrow screens. */
    function closeSidebarOnMobile() {
        if (window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT}px)`).matches) {
            dispatch(setSidebarCollapsed(true));
        }
    }

    /** Creates the shelf on the server and closes the form only after success. */
    const createShelf = useCreateShelf(() => setIsAddingShelf(false));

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
                <NavLink to={`/users/${encodeURIComponent(authUser?.username ?? "")}/profile`} className={styles.userSummary} onClick={closeSidebarOnMobile}>
                    <img src={DEFAULT_PROFILE_IMAGE} alt={authUser?.username ?? "Profile"} />
                    <span>
                        <strong>{displayName}</strong>
                        <small>@{authUser?.username ?? "Profile"}</small>
                    </span>
                </NavLink>

                <div className={styles.libraryMenu}>
                    {/* Total books and shelf count for the current user. */}
                    <div className={styles.libraryStats}>
                        <div><strong>{bookCountText}</strong><span>books</span></div>
                        <div><strong>{ownShelves.length}</strong><span>shelves</span></div>
                    </div>

                    <button type="button" className={styles.shelvesToggle} onClick={() => setShelvesOpen((open) => !open)} id="shelves-toggle"
                        aria-expanded={shelvesOpen}>
                        <span>My shelves</span>
                        <ChevronRight size={13} className={shelvesOpen ? styles.rotated : ""} />
                    </button>

                    {/* Shelf navigation is hidden while the section is collapsed. */}
                    {shelvesOpen && (
                        <div className={styles.shelfLinks}>
                            <NavLink
                                to={`/shelves/${ALL_BOOKS_SHELF_ID}`}
                                className={({ isActive }) => `${styles.shelfLink} ${isActive ? styles.shelfActive : ""}`}
                                onClick={closeSidebarOnMobile}
                            >
                                <BookOpen size={14} /><span>All books</span><strong>{bookCountText}</strong>
                            </NavLink>

                            <OwnShelvesNav onClick={closeSidebarOnMobile} />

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

                <NavLink to="/settings/profile" className={styles.updateDetails} onClick={closeSidebarOnMobile}>
                    <Settings size={14} /><span>Profile Settings</span>
                </NavLink>

                <button
                    type="button"
                    className={styles.sidebarLogout}
                    onClick={() => {
                        closeSidebarOnMobile();
                        navigate("/login", { replace: true }); // no "from" state after a deliberate logout
                        void dispatch(logoutUser());
                    }}
                >
                    <LogOut size={14} /><span>Log out</span>
                </button>
            </aside>
            {isAddingShelf && (
                <Modal
                    onClose={() => setIsAddingShelf(false)}
                    size="compact"
                    panelClassName={styles.shelfModal}
                    ariaLabel="Create a shelf"
                >
                    <AddOrEditShelf
                        onSave={createShelf}
                        onCancel={() => setIsAddingShelf(false)}
                    />
                </Modal>
            )}
        </>
    );
}