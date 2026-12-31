import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { MIN_SEARCH_LENGTH, toSearchTerm } from "../utils/searchTerm.ts";

const DEBOUNCE_MS = 300;

/**
 * Keeps a search input and a URL parameter in step. Typing reaches the URL after a short pause
 * and resets the page; back/forward navigation updates the input.
 */
export default function useDebouncedSearchParam(paramName: string, pageParamName: string) {
  const [params, setParams] = useSearchParams();
  const urlTerm = toSearchTerm(params.get(paramName));
  const [text, setText] = useState(urlTerm ?? "");
  const [syncedTerm, setSyncedTerm] = useState(urlTerm);

  if (urlTerm !== syncedTerm) {
    setSyncedTerm(urlTerm);
    // Keep what the user typed when the URL has no term because the text is still too short.
    if (urlTerm || text.trim().length >= MIN_SEARCH_LENGTH) setText(urlTerm ?? "");
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const nextTerm = toSearchTerm(text);
      if (nextTerm === urlTerm) return;
      setParams((current) => {
        const next = new URLSearchParams(current);
        if (nextTerm) next.set(paramName, nextTerm);
        else next.delete(paramName);
        next.set(pageParamName, "0");
        return next;
      }, { replace: true });
    }, DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [text, urlTerm, paramName, pageParamName, setParams]);

  return [text, setText] as const;
}