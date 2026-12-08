import { Navigate, Outlet, useLocation } from "react-router-dom";
import {  useAppDispatch, useAppSelector } from "../../Store/hooks.ts";
import { checkSession, selectAuthStatus } from "../../Store/sliceAuth.ts";

/** Shown while the startup session check is running, so no page flashes before the answer. */
function CheckingSession() {
  return <main aria-busy="true"><p>Loading…</p></main>;
}

/** Layout route: every child page needs a session. Anyone else is sent to /login. */
export default function RequireAuth() {
  const status = useAppSelector(selectAuthStatus);
  const location = useLocation();

  if (status === "checking") return <CheckingSession />;
  if (status === "anonymous") {
    return <Navigate to="/login" replace state={{ from: { pathname: location.pathname, search: location.search } }} />;
  }
  if (status === "pendingDeletion") {
    return <Navigate to="/login" replace />;
  }
  return <Outlet />;
}

/** Shown when the startup session check could not reach the server. */
function SessionUnavailable() {
  const dispatch = useAppDispatch();
  return (
    <main role="alert">
      <p>We can't reach ShelfShare right now. Check your connection and try again.</p>
      <button type="button" onClick={() => void dispatch(checkSession())}>Try again</button>
    </main>
  );
}
type FromState = { from?: { pathname?: string; search?: string } } | null;

/** Layout route for /login and /signup: a signed-in user goes back to where they came from, or to /library. */
export function RedirectIfAuthenticated() {
  const status = useAppSelector(selectAuthStatus);
  const location = useLocation();

  if (status === "checking") return <CheckingSession />;
  if (status === "unavailable") return <SessionUnavailable />;
  if (status === "authenticated") {
    const from = (location.state as FromState)?.from;
    const path = from?.pathname ?? "/library";
    const target = path.startsWith("/") && !path.startsWith("//") ? `${path}${from?.search ?? ""}` : "/library";
    return <Navigate to={target} replace />;
  }
  return <Outlet />;
}

