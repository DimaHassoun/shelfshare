//imports
import { useState } from "react";
import { BookOpen, ChevronRight, LogOut, Plus, Settings } from "lucide-react";
import { useAppDispatch, useAppSelector, useCurrentUserId } from "../../Store/hooks.ts";
import { NavLink, useNavigate } from "react-router-dom";
//redux store
import {
    createShelf as createShelfThunk,
    selectShelvesByUserId,
} from "../../Store/sliceShelf.ts";
import { setSidebarCollapsed } from "../../Store/sliceSideBar.ts";
import { selectBookCountByUserID } from "../../Store/sliceBook.ts";
import { selectUserById } from "../../Store/sliceUsers.ts";
//other components
import AddOrEditShelf from "../AddOrEditShelf/AddOrEditShelf.tsx";
import Modal from "../Modal/Modal.tsx";
import { DEFAULT_PROFILE_IMAGE } from "../../constants/images.ts";
import { ALL_BOOKS_SHELF_ID } from "../../constants/shelves.ts";
import { MOBILE_BREAKPOINT } from "../../constants/breakpoints.ts";
//types
import styles from "./Sidebar.module.css";
import OwnShelvesNav from "./OwnShelvesNav.tsx";

/** Props used to keep the sidebar's collapsed state in sync with the page layout. */
type Props = {
    isCollapsed: boolean;
};

/** Renders the user's profile, shelf navigation, and shelf-management controls. */
export default function Sidebar({ isCollapsed }: Props) {
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const currentUserId = useCurrentUserId();
    // This app currently uses a fixed demo user.
    const currentUser = useAppSelector((state) => selectUserById(state, currentUserId));
    // Controls whether the shelf links are shown.
    const [shelvesOpen, setShelvesOpen] = useState(true);
    // Opens the form to create a shelf.
    const [isAddingShelf, setIsAddingShelf] = useState(false);
    const myShelves = useAppSelector((state) => selectShelvesByUserId(state, currentUserId));
    // Total books owned by the user, independent of shelf placement.
    const myBookCount = useAppSelector((state) => selectBookCountByUserID(state, currentUserId));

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
