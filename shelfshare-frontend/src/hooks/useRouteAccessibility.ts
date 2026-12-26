import { useEffect, useRef } from "react";
import { useLocation, useMatches } from "react-router-dom";
import { getRouteTitle } from "../utils/routeTitle.ts";

/** Updates the tab title and moves focus to the page content after a navigation. */
export default function useRouteAccessibility() {
  const title = getRouteTitle(useMatches());
  const { pathname } = useLocation();
  const previousPathname = useRef(pathname);

  useEffect(() => {
    document.title = title;
  }, [title]);

  useEffect(() => {
    // Skip the first load: the browser already starts at the top of the page.
    if (previousPathname.current === pathname) return;
    previousPathname.current = pathname;
    document.getElementById("main-content")?.focus({ preventScroll: true });
  }, [pathname]);
}