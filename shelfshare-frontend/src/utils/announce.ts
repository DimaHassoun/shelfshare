const ANNOUNCE_EVENT = "shelfshare:announce";

/** Sends a short message to the app-wide screen reader region. */
export function announce(message: string) {
  window.dispatchEvent(new CustomEvent<string>(ANNOUNCE_EVENT, { detail: message }));
}

export function addAnnounceListener(listener: (message: string) => void) {
  const handle = (event: Event) => listener((event as CustomEvent<string>).detail);
  window.addEventListener(ANNOUNCE_EVENT, handle);
  return () => window.removeEventListener(ANNOUNCE_EVENT, handle);
}