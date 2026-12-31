import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAppSelector } from "../../Store/hooks.ts";
import { selectAuthStatus } from "../../Store/sliceAuth.ts";
import SessionUnavailable from "../SessionUnavailable/SessionUnavailable.tsx";
import useAnnounce from "../../hooks/useAnnounce.ts";

/** Shown while the startup session check is running, so no page flashes before the answer. */
function CheckingSession() {
  useAnnounce("Loading…");
  return <main aria-busy="true"><p>Loading…</p></main>;
}

/** Layout route: every child page needs a session. Anyone else is sent to /login. */
export default function RequireAuth() {
  const status = useAppSelector(selectAuthStatus);
  const location = useLocation();

  if (status === "checking") return <CheckingSession />;
  // The server could not answer: we do not know whether the user is logged in, so show nothing protected.
  if (status === "unavailable") return <SessionUnavailable />;
  if (status === "anonymous") {
    return <Navigate to="/login" replace state={{ from: { pathname: location.pathname, search: location.search } }} />;
  }
  if (status === "pendingDeletion") {
    return <Navigate to="/login" replace />;
  }
  return <Outlet />;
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