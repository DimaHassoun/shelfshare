/** Configures the application routes and mounts the React app with its providers. */
//imports
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import "@fontsource/playfair-display/400.css";
import "@fontsource/playfair-display/600.css";
import "@fontsource/playfair-display/700.css";
import "@fontsource/playfair-display/400-italic.css";
import "@fontsource/playfair-display/600-italic.css";
import "@fontsource/playfair-display/700-italic.css";
import "@fontsource/lora/400-italic.css";
import "@fontsource/noto-sans-hebrew/400.css";
import "@fontsource/noto-sans-hebrew/700.css";
import "@fontsource/noto-sans-arabic/400.css";
import "@fontsource/noto-sans-arabic/700.css";
import './index.css'
import App from './App.tsx'
import { Provider } from 'react-redux'
import { store } from "./Store/store.ts"
import { checkSession, sessionEnded, } from "./Store/sliceAuth.ts"
import { setPendingDeletionHandler, setUnauthorizedHandler, setConnectionHandler } from "./api/http.ts"
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import { connectionReported } from "./Store/sliceConnection.ts"
import { notifyToast } from "./utils/toastEvents.ts"
//pages component for pages
import MyLibraryPage from './pages/LibraryPage/MyLibraryPage.tsx'
import UserLibraryPage from './pages/LibraryPage/UserLibraryPage.tsx'
import ComponentDiscover from './pages/DiscoverPage/DiscoverPage.tsx'
import FullShelfPage from './pages/FullShelfPage/FullShelfPage.tsx'
import LoginSignUp from './pages/LoginSignupPage/LoginSignup.tsx'
import OthersProfile from './pages/Profile/OthersProfile.tsx'
import MyDetailsPage from './pages/UpdateMyDetailsPage/MyDetailsPage.tsx'
import MyProfile from './pages/Profile/MyProfile.tsx'
import ForgotPasswordPage from './pages/ForgotPasswordPage/ForgotPasswordPage.tsx'
import ResetPasswordPage from './pages/ResetPasswordPage/ResetPasswordPage.tsx'
import ErrorFallback from './components/ErrorFallback/ErrorFallback.tsx'
import AppErrorBoundary from './components/ErrorFallback/AppErrorBoundary.tsx'
import AccessibilityPage from './pages/AccessibilityPage/AccessibilityPage.tsx'
import Tamplet from './components/Tamplet/Tamplet.tsx'
//route guards
import RequireAuth, { RedirectIfAuthenticated } from './components/RequireAuth/RequireAuth.tsx'
import ShelfShareBook from './components/FlipBook/ShelfShareBook.tsx';

// A 401 from any protected request means the session is gone: wipe the store and show the login page.
// The toast says why, but only for a user who was really logged in (parallel 401s would repeat it).
setUnauthorizedHandler(() => {
  const wasLoggedIn = store.getState().auth.status === "authenticated";
  store.dispatch(sessionEnded());
  if (wasLoggedIn) notifyToast("Your session expired. Please log in again.", "error");
});
// Tell the connection slice whether the server answered; skip the no-op "still online" case.
setConnectionHandler((isOnline) => {
  if (isOnline && store.getState().connection.status === "online") return;
  store.dispatch(connectionReported(isOnline));
});

setPendingDeletionHandler(() => { void store.dispatch(checkSession()); });
// Ask the server once whether the browser already has a valid session.
void store.dispatch(checkSession());

const Router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    errorElement: <ErrorFallback isPageRoot />,
    children: [
      { index: true, element: <Navigate to="/login" replace /> },
      {
        // Only for signed-out visitors; a signed-in user is redirected away.
        element: <RedirectIfAuthenticated />,
        children: [
          { path: "login", element: <LoginSignUp />, handle: { title: "Log in" } },
          { path: "signup", element: <LoginSignUp />, handle: { title: "Sign up" } },
        ],
      },
      {
        // Every page below needs a session. Anyone else is redirected to /login.
        element: <RequireAuth />,
        children: [
          {
            // Use the shared layout as a parent route so its navbar and sidebar stay mounted as child routes change.
            element: <Tamplet />,
            children: [
              {
                // A crashed page keeps the navbar and sidebar usable.
                errorElement: <ErrorFallback />,
                children: [
                  { path: "library", element: <MyLibraryPage />, handle: { title: "My library" } },
                  { path: "shelves/:shelfId", element: <FullShelfPage />, handle: { title: "Shelf" } },
                  { path: "users/:username", element: <UserLibraryPage />, handle: { title: ({ username }: { username?: string }) => `${username}'s library` } },
                  { path: "users/:username/profile", element: <OthersProfile />, handle: { title: ({ username }: { username?: string }) => `${username}'s profile` } },
                  { path: "guide-page", element: <ShelfShareBook />, handle: { title: "Guide" } },

                  {
                    path: "settings",
                    children: [
                      { path: "profile", element: <MyDetailsPage />, handle: { title: "Profile settings" } },
                      { path: "privacy", element: <MyProfile />, handle: { title: "Privacy settings" } },

                    ],
                  },
                  { path: "discover", element: <ComponentDiscover />, handle: { title: "Discover" } },
                ],
              },
            ],
          },
        ],
      },
      // Public recovery pages: outside both guards, so a reset link works in any state.
      { path: "forgot-password", element: <ForgotPasswordPage />, handle: { title: "Forgot password" } },
      { path: "reset-password", element: <ResetPasswordPage />, handle: { title: "Reset password" } },
      { path: "accessibility", element: <AccessibilityPage />, handle: { title: "Accessibility" } },
      // Any unknown URL goes to /login (a signed-in user is then sent on to /library).
      { path: "*", element: <Navigate to="/login" replace /> },
    ],
  },
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <Provider store={store}>
        <RouterProvider router={Router} />
      </Provider>
    </AppErrorBoundary>
  </StrictMode>,
)