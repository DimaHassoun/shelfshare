type Params = Record<string, string | undefined>;

/** Put this in a route's "handle" to name the page. */
export type RouteHandle = { title: string | ((params: Params) => string) };

type Match = { params: Params; handle?: unknown };

const APP_NAME = "ShelfShare";

/** Builds the document title from the deepest matched route that has one. */
export function getRouteTitle(matches: Match[]): string {
  for (const match of [...matches].reverse()) {
    const title = (match.handle as RouteHandle | undefined)?.title;
    if (title) return `${typeof title === "function" ? title(match.params) : title} | ${APP_NAME}`;
  }
  return APP_NAME;
}