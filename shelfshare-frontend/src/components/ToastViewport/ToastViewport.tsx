import { useEffect, useRef, useState } from "react";
import ToastNoteMessage from "../ToastNoteMessage/ToastNoteMessage.tsx";
import { addToastListener, type ToastActionType } from "../../utils/toastEvents.ts";

type ToastState = { id: number; message: string; actionType: ToastActionType };

const SUCCESS_VISIBLE_MS = 5000;
const ERROR_VISIBLE_MS = 10000;

/**
 * Subscribes to app-wide toast events and renders one timed notification.
 * The live regions stay mounted, so screen readers announce what appears inside them.
 */
export default function ToastViewport() {
  const [toast, setToast] = useState<ToastState | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const nextId = useRef(0);

  useEffect(() => addToastListener(({ message, actionType }) => {
    nextId.current += 1;
    setIsPaused(false);
    setToast({ id: nextId.current, message, actionType });
  }), []);

  // The timer stops while the user points at or focuses the message.
  useEffect(() => {
    if (!toast || isPaused) return;
    const duration = toast.actionType === "error" ? ERROR_VISIBLE_MS : SUCCESS_VISIBLE_MS;
    const timer = window.setTimeout(() => setToast(null), duration);
    return () => window.clearTimeout(timer);
  }, [toast, isPaused]);

  const content = toast && (
    <div key={toast.id}
      onMouseEnter={() => setIsPaused(true)} onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)} onBlur={() => setIsPaused(false)}>
      <ToastNoteMessage message={toast.message} actionType={toast.actionType} onClose={() => setToast(null)} />
    </div>
  );

  return (
    <>
      <div role="status">{toast?.actionType === "confirm" && content}</div>
      <div role="alert">{toast?.actionType === "error" && content}</div>
    </>
  );
}