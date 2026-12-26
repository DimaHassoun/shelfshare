import { useEffect, useLayoutEffect, useRef, type ReactNode, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./Modal.module.css";

/** Content, accessibility labels, and dismissal options for a modal dialog. */
type Props = {
  children: ReactNode;
  onClose: () => void;
  size?: "small" | "compact" | "medium" | "large" | "wide";
  role?: "dialog" | "alertdialog";
  ariaLabel?: string;
  ariaLabelledBy?: string;
  panelClassName?: string;
  layer?: "base" | "nested";
  closeOnBackdrop?: boolean;
  ariaDescribedBy?: string;
};

// Only the topmost modal responds to keyboard input when dialogs are nested.
const modalStack: symbol[] = [];
let activeModalCount = 0;
let previousBodyOverflow = "";

/**
 * Provides the shared dialog shell used by app dialogs so they render above page layouts
 * and consistently support focus management and keyboard navigation, with optional backdrop dismissal.
 */
export default function Modal({
  children,
  onClose,
  size = "medium",
  role = "dialog",
  ariaLabel,
  ariaLabelledBy,
  panelClassName,
  layer = "base",
  closeOnBackdrop = false,
  ariaDescribedBy,
}: Props) {
  const panelRef = useRef<HTMLElement>(null);
  const onCloseRef = useRef(onClose);
  // Read during the first render: React applies autoFocus before effects run.
  const [opener] = useState(() => (document.activeElement instanceof HTMLElement ? document.activeElement : null));
  const initialFocusRef = useRef<HTMLElement | null>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  // Keep the keyboard listener stable while calling the latest close handler.
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Move focus into the dialog on open and give it back on close.
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const activeIsInside = panel.contains(active);
    // An element with autoFocus already has the focus.
    if (activeIsInside) initialFocusRef.current = active;
    // If the opener is gone (one dialog replaced another), use where the old dialog put the focus.
    returnFocusRef.current ??= opener?.isConnected ? opener : activeIsInside ? null : active;

    const target = initialFocusRef.current ?? panel.querySelector<HTMLElement>(
      "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])",
    ) ?? panel;
    target.focus();

    return () => {
      if (returnFocusRef.current?.isConnected) returnFocusRef.current.focus();
    };
  }, [opener]);

  // Keep the page from scrolling while any modal, including a nested one, is open.
  useEffect(() => {
    if (activeModalCount === 0) {
      previousBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    activeModalCount += 1;

    return () => {
      activeModalCount -= 1;
      if (activeModalCount === 0) {
        document.body.style.overflow = previousBodyOverflow;
      }
    };
  }, []);

  // Register this dialog's keyboard handler and remove it when the dialog unmounts.
  useEffect(() => {
    const token = Symbol("modal");
    modalStack.push(token);

    function handleKeyDown(event: KeyboardEvent) {
      if (modalStack[modalStack.length - 1] !== token) return;

      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        onCloseRef.current();
        return;
      }

      // Keep Tab and Shift+Tab navigation inside the active dialog.
      if (event.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;

      const focusable = Array.from(panel.querySelectorAll<HTMLElement>(
        "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])",
      )).filter((element) => element.getClientRects().length > 0);

      if (!focusable.length) {
        event.preventDefault();
        panel.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const activeElement = document.activeElement;
      if (event.shiftKey && (activeElement === first || !panel.contains(activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (activeElement === last || !panel.contains(activeElement))) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      const stackIndex = modalStack.indexOf(token);
      if (stackIndex !== -1) modalStack.splice(stackIndex, 1);
    };
  }, []);

  // Portal to body so dialog positioning is not constrained by its caller's layout.
  return createPortal(
    <div
      className={`${styles.backdrop} ${styles[layer]}`}
      role="presentation"
      onClick={(event) => {
        event.stopPropagation();
        if (closeOnBackdrop && event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={panelRef}
        className={`${styles.panel} ${styles[size]} ${panelClassName ?? ""}`}
        role={role}
        aria-modal="true"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        aria-describedby={ariaDescribedBy}
      >
        {children}
      </section>
    </div>,
    document.body,
  );
}
