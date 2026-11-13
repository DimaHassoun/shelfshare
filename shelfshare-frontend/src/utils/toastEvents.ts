/** Visual and accessibility treatment for an app-wide toast notification. */
export type ToastActionType = "confirm" | "error";

/** Data sent from a feature to the app-level toast viewport. */
export type ToastDetail = {
  message: string;
  actionType: ToastActionType;
};

const TOAST_EVENT = "shelfshare:toast";

/** Broadcasts a toast event so the shared ToastViewport can display a notification. */
export function notifyToast(message: string, actionType: ToastActionType = "confirm") {
  window.dispatchEvent(new CustomEvent<ToastDetail>(TOAST_EVENT, {
    detail: { message, actionType },
  }));
}

/** Subscribes to toast events and returns a cleanup function for the subscription. */
export function addToastListener(listener: (toast: ToastDetail) => void) {
  const handleToast = (event: Event) => {
    listener((event as CustomEvent<ToastDetail>).detail);
  };
  window.addEventListener(TOAST_EVENT, handleToast);
  return () => window.removeEventListener(TOAST_EVENT, handleToast);
}
