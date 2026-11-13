import { useEffect, useRef, useState } from "react";
import ToastNoteMessage from "../ToastNoteMessage/ToastNoteMessage.tsx";
import { addToastListener, type ToastActionType } from "../../utils/toastEvents.ts";

type ToastState = {
  message: string;
  actionType: ToastActionType;
};

/**
 * Subscribes to app-wide toast events and renders one timed notification.
 * This keeps individual features from needing their own toast state and timeout logic.
 */
export default function ToastViewport() {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    // Replace any active toast when a new app-wide notification arrives.
    const unsubscribe = addToastListener(({ message, actionType }) => {
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
      setToast({ message, actionType });
      timeoutRef.current = window.setTimeout(() => {
        setToast(null);
        timeoutRef.current = null;
      }, 3000);
    });

    return () => {
      // Remove the event listener and timer when the app-level viewport unmounts.
      unsubscribe();
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    };
  }, []);

  if (!toast) return null;

  // Pass dismissal through so the toast can be closed before its timer expires.
  return (
    <ToastNoteMessage
      message={toast.message}
      actionType={toast.actionType}
      onClose={() => {
        if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
        setToast(null);
      }}
    />
  );
}
