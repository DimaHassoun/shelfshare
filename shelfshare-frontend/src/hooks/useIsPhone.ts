import { useSyncExternalStore } from "react";
import { MOBILE_BREAKPOINT } from "../constants/breakpoints.ts";

export const MAX_PHONE_ROWS = 3;
const PHONE_QUERY = `(max-width: ${MOBILE_BREAKPOINT}px)`;

function subscribe(onChange: () => void) {
  const media = window.matchMedia(PHONE_QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}
const getSnapshot = () => window.matchMedia(PHONE_QUERY).matches;

export default function useIsPhone(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}