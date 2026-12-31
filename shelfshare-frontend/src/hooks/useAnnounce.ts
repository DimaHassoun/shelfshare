import { useEffect } from "react";
import { announce } from "../utils/announce.ts";

/** Announces the message while it is set, and clears the region afterwards. */
export default function useAnnounce(message: string) {
  useEffect(() => {
    if (!message) return;
    announce(message);
    return () => announce("");
  }, [message]);
}