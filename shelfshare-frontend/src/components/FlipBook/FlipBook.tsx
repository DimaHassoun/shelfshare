
import styles from "./FlipBook.module.css";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";

export type Spread = { label: string; left: ReactNode; right: ReactNode };

type Turn = { to: number; progress: number };
type Drag = { id: number; side: 1 | -1; x: number; y: number; canDrag: boolean; moved: boolean };

const INTERACTIVE = "a,button,input,select,textarea,label,[role=tab],[role=slider],[data-no-flip]";
const DURATION = 700;

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function FlipBook({ spreads, title }: { spreads: Spread[]; title: string }) {
  const [index, setIndex] = useState(0);
  const [turn, setTurn] = useState<Turn | null>(null);
  const [bounce, setBounce] = useState<1 | -1 | 0>(0);
  const frame = useRef(0);
  const busy = useRef(false);
  const drag = useRef<Drag | null>(null);
  const progress = useRef(0);
  const rootRef = useRef<HTMLElement>(null);

  const exists = (i: number) => i >= 0 && i < spreads.length;

  const animate = useCallback((to: number, from: number, end: 0 | 1) => {
    busy.current = true;
    const start = performance.now();
    const length = Math.max(200, DURATION * Math.abs(end - from));
    const tick = (now: number) => {
      const t = clamp((now - start) / length, 0, 1);
      const eased = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      if (t < 1) {
        setTurn({ to, progress: from + (end - from) * eased });
        frame.current = requestAnimationFrame(tick);
        return;
      }
      if (end === 1) setIndex(to);
      setTurn(null);
      busy.current = false;
    };
    frame.current = requestAnimationFrame(tick);
  }, []);

  const goTo = useCallback((to: number) => {
    if (busy.current || drag.current?.moved || to === index) return;
    if (to < 0 || to >= spreads.length) {
      if (!reducedMotion()) setBounce(to < 0 ? -1 : 1);
    } else if (reducedMotion()) {
      setIndex(to);
    } else {
      animate(to, 0, 1);
    }
  }, [animate, index, spreads.length]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  /** Page keys work only while focus is inside the book, so the rest of the page scrolls normally. */
  function onKeyDown(e: KeyboardEvent<HTMLElement>) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const target = e.target as HTMLElement;
    if (target.closest("input,textarea,select,[contenteditable=true],[role=slider]")) return;
    // Space on a focused button or link keeps its normal meaning.
    if (e.key === " " && target.closest("button,a")) return;

    let step = 0;
    if (e.key === "ArrowRight" || e.key === "PageDown") step = 1;
    else if (e.key === "ArrowLeft" || e.key === "PageUp") step = -1;
    else if (e.key === " ") step = e.shiftKey ? -1 : 1;
    if (!step) return;
    e.preventDefault();
    // The corner button disappears while the page turns, so keep focus on the book.
    if (target.closest("[data-corner]")) rootRef.current?.focus({ preventScroll: true });
    goTo(index + step);
  }

  /** The free page edge follows the pointer: edge x = spine + pageWidth * cos(pi * progress). */
  function progressAt(e: PointerEvent<HTMLDivElement>, side: 1 | -1) {
    const box = e.currentTarget.getBoundingClientRect();
    const half = box.width / 2;
    const fromSpine = (e.clientX - box.left - half) * side;
    return Math.acos(clamp(fromSpine / half, -1, 1)) / Math.PI;
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (busy.current || e.button !== 0) return;
    const target = e.target as HTMLElement;
    const corner = target.closest<HTMLElement>("[data-corner]");
    if (!corner && target.closest(INTERACTIVE)) return;

    const box = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width;
    const side = corner ? (Number(corner.dataset.corner) as 1 | -1) : x >= 0.5 ? 1 : -1;
    const nearEdge = x < 0.12 || x > 0.88;
    drag.current = { id: e.pointerId, side, x: e.clientX, y: e.clientY, canDrag: !!corner || nearEdge, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
    d.moved = true;
    const to = index + d.side;
    if (!d.canDrag || !exists(to) || reducedMotion()) return;
    progress.current = progressAt(e, d.side);
    setTurn({ to, progress: progress.current });
  }

  function onPointerEnd(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    rootRef.current?.focus({ preventScroll: true });
    const to = index + d.side;
    const cancelled = e.type === "pointercancel";

    if (!d.moved) {
      if (!cancelled) goTo(to);
      return;
    }
    if (!d.canDrag) return;
    if (!exists(to)) {
      if (!cancelled) goTo(to); // boundary bounce
    } else if (reducedMotion()) {
      if (!cancelled) setIndex(to);
    } else if (turn) {
      animate(to, progress.current, !cancelled && progress.current > 0.4 ? 1 : 0);
    }
  }

  const forward = turn ? turn.to > index : true;
  const p = turn?.progress ?? 0;
  const shade = Math.sin(p * Math.PI);
  const current = spreads[index];
  if (!current) return null;
  const next = turn ? spreads[turn.to] : current;

  // What lies flat under the turning leaf.
  const left = turn && !forward ? next.left : current.left;
  const right = turn && forward ? next.right : current.right;

  return (
    <section className={styles.root} aria-label={title} ref={rootRef} tabIndex={0} onKeyDown={onKeyDown}>
      <div
        className={`${styles.book} ${bounce === 1 ? styles.bounceEnd : ""} ${bounce === -1 ? styles.bounceStart : ""}`}
        style={{ "--shade": shade } as CSSProperties}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onAnimationEnd={() => setBounce(0)}
      >
        <div className={`${styles.page} ${styles.left}`}>
          {left}
          {turn && forward && <span className={styles.cast} />}
        </div>
        <div className={`${styles.page} ${styles.right}`}>
          {right}
          {turn && !forward && <span className={styles.cast} />}
        </div>

        {turn && (
          <div
            className={`${styles.leaf} ${forward ? styles.leafForward : styles.leafBackward}`}
            style={{ transform: `rotateY(${(forward ? -180 : 180) * p}deg)` }}
            aria-hidden="true"
          >
            <div className={`${styles.page} ${styles.face} ${forward ? styles.right : styles.left}`}>
              {forward ? current.right : current.left}
              <span className={styles.crease} />
            </div>
            <div className={`${styles.page} ${styles.face} ${styles.back} ${forward ? styles.left : styles.right}`}>
              {forward ? next.left : next.right}
              <span className={styles.crease} />
            </div>
          </div>
        )}

        {!turn && ([-1, 1] as const).map((side) => exists(index + side) && (
          <button
            key={side}
            type="button"
            data-corner={side}
            className={`${styles.ear} ${side === 1 ? styles.earRight : styles.earLeft}`}
            aria-label={side === 1 ? "Next page" : "Previous page"}
            // Pointer clicks are handled above; this covers Enter and Space.
            onClick={(e) => {
              if (e.detail !== 0) return;
              rootRef.current?.focus({ preventScroll: true });
              goTo(index + side);
            }}
          >
            <span aria-hidden="true">{side === 1 ? "›" : "‹"}</span>
          </button>
        ))}
      </div>

      <nav className={styles.controls} aria-label="Spreads">
        <button type="button" onClick={() => goTo(index - 1)} aria-disabled={index === 0}>Previous</button>
        {spreads.map((spread, i) => (
          <button
            key={spread.label}
            type="button"
            className={styles.dot}
            aria-label={spread.label}
            aria-current={i === index ? "page" : undefined}
            onClick={() => goTo(i)}
          />
        ))}
        <button type="button" onClick={() => goTo(index + 1)} aria-disabled={index === spreads.length - 1}>Next</button>
      </nav>
      <p className={styles.status} aria-live="polite">{current.label}, {index + 1} of {spreads.length}</p>
    </section>
  );
}
