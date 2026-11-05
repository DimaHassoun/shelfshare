/* *Created By Dima H App BookShelf */

import { useDispatch, useSelector } from "react-redux";
import { useEffect, useState } from "react";
import { BookOpen, ChevronRight, EllipsisVertical, LogOut, Plus, Settings } from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import Navbar from "../../components/Navbar/Navbar.tsx";
import styles from "./TampletPage.module.css";
import type { Shelf } from "../../types/shelf.ts";
import type { ShelfIdBrand, UserIdBrand } from "../../types/brand.ts";
import { addShelf, removeShelf, selectShelvesByUserId, updateShelf } from "../../Store/sliceShelf.ts";
import AddOrEditShelf from "../../components/AddOrEditShelf/AddOrEditShelf.tsx";
import ConfirmationMessage from "../../components/ConfirmationMessage/ConfirmationMessage.tsx";
import type { user } from "../../types/users.ts";
import { selectIsSidbarCollapsed, setSidebarCollapsed } from "../../Store/sliceSideBar.ts";
import { selectBookCountByUserID } from "../../Store/sliceBook.ts";
import { selectBookCountsByShelfId } from "../../Store/sliceBookShelf.ts";

type Props = {
  children: React.ReactNode;
};

export default function TampletPage({ children }: Props) {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const isCollapsed = useSelector(selectIsSidbarCollapsed);
  const bookCountsByShelfId = useSelector(selectBookCountsByShelfId);

  const currentUser = useSelector((state: any) => state.users.mockUsers.find((entry: user) => entry.id === "1")) as user | undefined;

  const [shelvesOpen, setShelvesOpen] = useState(true);
  const [menu, setMenu] = useState<{ shelf: Shelf; x: number; y: number } | null>(null);
  const [editingShelf, setEditingShelf] = useState<Shelf | null>(null);
  const [isAddingShelf, setIsAddingShelf] = useState(false);
  const [shelfToDelete, setShelfToDelete] = useState<Shelf | null>(null);
  const currentUserId = "1" as UserIdBrand;

  const myShelves = useSelector((state: any) => selectShelvesByUserId(state, currentUserId));
  const myBookCount = useSelector((state: any) => selectBookCountByUserID(state, currentUserId))
  /* books.filter((i: Book) => i.ownerId === currentUserId).length; */

  useEffect(() => {
    function closeMenu() { setMenu(null); }
    window.addEventListener("click", closeMenu);
    return () => window.removeEventListener("click", closeMenu);
  }, []);

  function createShelf(name: string) {
    dispatch(addShelf({ id: `shelf-${Date.now()}` as ShelfIdBrand, name, ownerId: currentUserId }));
    setIsAddingShelf(false);
  }

  function editShelf(name: string) {
    if (!editingShelf) return;
    dispatch(updateShelf({ id: editingShelf.id, name }));
    setEditingShelf(null);
  }

  function deleteShelf(shelf: Shelf) {
    dispatch(removeShelf(shelf.id));
    setMenu(null);
    if (window.location.pathname === `/library/shelf/${shelf.id}`) navigate("/");
  }

  function closeSidebarOnMobile() {
    if (window.matchMedia("(max-width: 680px)").matches) {
      dispatch(setSidebarCollapsed(true));
    }
  }

  function openShelfMenu(event: React.MouseEvent<HTMLButtonElement>, shelf: Shelf) {
    event.preventDefault();
    event.stopPropagation();
    const bounds = event.currentTarget.getBoundingClientRect();
    setMenu({ shelf, x: bounds.right - 120, y: bounds.bottom });
    
  }

  console.log(`Is the sidebar collapsed (F/T):${isCollapsed}`);

  return (
    <div>
      <section>
        <div>
          <Navbar />
        </div>

        <div className={`${styles.gridContainer} ${isCollapsed ? styles.collapsed : ""}`}>
          <aside className={`${styles.box} ${styles.sidebar}`}>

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
              <img src={currentUser?.image || "/default-profile.svg"} alt={currentUser ? `${currentUser.Fname} ${currentUser.Lname}` : "Profile"} />
              <span><strong>{currentUser ? `${currentUser.Fname} ${currentUser.Lname}` : "Your profile"}</strong><small>@{currentUser?.username ?? "reader"}</small></span>
            </NavLink>

            <div className={styles.libraryMenu}>
              <div className={styles.libraryStats}>
                <div><strong>{myBookCount}</strong><span>books</span></div>
                <div><strong>{myShelves.length}</strong><span>shelves</span></div>
              </div>

              <button type="button" className={styles.shelvesToggle} onClick={() => setShelvesOpen((open) => !open)}>
                <span>My shelves</span><ChevronRight size={13} className={shelvesOpen ? styles.rotated : ""} />
              </button>

              {shelvesOpen && <div className={styles.shelfLinks}>
                <NavLink to="/library/shelf/all-books" className={({ isActive }) => `${styles.shelfLink} ${isActive ? styles.shelfActive : ""}`} onClick={closeSidebarOnMobile}>
                  <BookOpen size={14} /><span>All books</span><strong>{myBookCount}</strong>
                </NavLink>

                {myShelves.map((shelf: Shelf) => {
                  return <div key={shelf.id} className={styles.shelfItem}>
                    <NavLink to={`/library/shelf/${shelf.id}`} className={styles.shelfLink} onClick={closeSidebarOnMobile} onContextMenu={(event) => { event.preventDefault(); event.stopPropagation(); setMenu({ shelf, x: event.clientX, y: event.clientY }); }}>
                      <BookOpen size={14} /><span>{shelf.name}</span><strong>{bookCountsByShelfId[shelf.id] ?? 0}</strong>
                    </NavLink>
                    <button type="button" className={styles.shelfActionsButton} aria-label={`Edit ${shelf.name} shelf options`} onClick={(event) => openShelfMenu(event, shelf)}>
                      <EllipsisVertical size={18} />
                    </button>
                  </div>;
                })}

                <button type="button" className={styles.createShelf} onClick={() => { closeSidebarOnMobile(); setIsAddingShelf(true); }}><Plus size={14} /><span>Create a shelf...</span></button>
              </div>}

            </div>

            <NavLink to="/profile/details" className={styles.updateDetails} onClick={closeSidebarOnMobile}><Settings size={14} /><span>Update details</span></NavLink>
            <button type="button" className={styles.sidebarLogout} onClick={() => { closeSidebarOnMobile(); navigate("/login-signup"); }}><LogOut size={14} /><span>Log out</span></button>
          </aside>

          {/**Main */}
          <main className={`${styles.box} ${styles.content}`}>
            {children}
          </main>
        </div>
      </section>


      {menu && <div className={styles.shelfMenu} style={{ left: menu.x, top: menu.y }} onClick={(event) => event.stopPropagation()}>
        <button type="button" onClick={() => { setEditingShelf(menu.shelf); setMenu(null); }}>Edit</button>
        <button type="button" onClick={() => { setShelfToDelete(menu.shelf); setMenu(null); }}>Delete</button>
      </div>}

      {(editingShelf || isAddingShelf) && <div className={styles.shelfModalBackdrop} role="presentation">
        <section className={styles.shelfModal} role="dialog" aria-modal="true">
          <AddOrEditShelf shelf={editingShelf ?? undefined} onSave={editingShelf ? editShelf : createShelf} onCancel={() => { setEditingShelf(null); setIsAddingShelf(false); }} />
        </section>
      </div>}

      {shelfToDelete && <ConfirmationMessage
       actionType="Danger"
        message={`Delete "${shelfToDelete.name}"?`}
        confirmationMessage="This shelf and its book links will be removed permanently."
        confirmLabel="Delete shelf"
        onConfirm={() => {deleteShelf(shelfToDelete); setShelfToDelete(null);}}
        onCancel={() => setShelfToDelete(null)}

      />}

    </div>
  );
}
