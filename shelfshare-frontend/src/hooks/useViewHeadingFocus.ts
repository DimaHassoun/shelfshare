import { useEffect, useRef } from "react";

/** Focuses the new view's heading when a dialog swaps its content, so focus is not lost. */
export default function useViewHeadingFocus(view: string) {
  const previousView = useRef(view);

  useEffect(() => {
    // The first view is skipped: the Modal sets the initial focus.
    if (previousView.current === view) return;
    previousView.current = view;
    document.querySelector<HTMLElement>("[data-view-heading]")?.focus();
  }, [view]);
}