/** Configures the application routes and mounts the React app with its providers. */
//imports
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { Provider } from 'react-redux'
import { store } from "./Store/store.ts"
import { checkSession, sessionEnded } from "./Store/sliceAuth.ts"
import { setPendingDeletionHandler, setUnauthorizedHandler } from "./api/http.ts"
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
//pages
import MyLibraryPage from './pages/LibraryPage/MyLibraryPage.tsx'
import UserLibraryPage from './pages/LibraryPage/UserLibraryPage.tsx'
import ComponentDiscover from './pages/DiscoverPage/DiscoverPage.tsx'
import FullShelfPage from './pages/FullShelfPage/FullShelfPage.tsx'
import LoginSignUp from './pages/LoginSignupPage/LoginSignup.tsx'
import OthersProfile from './pages/Profile/OthersProfile.tsx'
import MyDetailsPage from './pages/UpdateMyDetailsPage/MyDetailsPage.tsx'
import MyProfile from './pages/Profile/MyProfile.tsx'
//frame component for pages
import Tamplet from './components/Tamplet/Tamplet.tsx'
//route guards
import RequireAuth, { RedirectIfAuthenticated } from './components/RequireAuth/RequireAuth.tsx'

// A 401 from any protected request means the session is gone: wipe the store and show the login page.
setUnauthorizedHandler(() => { store.dispatch(sessionEnded()); });
setPendingDeletionHandler(() => { void store.dispatch(checkSession()); });
// Ask the server once whether the browser already has a valid session.
void store.dispatch(checkSession());

const Router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      { index: true, element: <Navigate to="/login" replace /> },
      {
        // Only for signed-out visitors; a signed-in user is redirected away.
        element: <RedirectIfAuthenticated />,
        children: [
          { path: "login", element: <LoginSignUp /> },
          { path: "signup", element: <LoginSignUp /> },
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
              { path: "library", element: <MyLibraryPage /> },
              { path: "shelves/:shelfId", element: <FullShelfPage /> },
              { path: "users/:username", element: <UserLibraryPage /> },
              { path: "users/:username/profile", element: <OthersProfile /> },
              {
                path: "settings",
                children: [
                  { path: "profile", element: <MyDetailsPage /> },
                  { path: "privacy", element: <MyProfile /> },
                ],
              },
              { path: "discover", element: <ComponentDiscover /> },
            ],
          },
        ],
      },
      // Any unknown URL goes to /login (a signed-in user is then sent on to /library).
      { path: "*", element: <Navigate to="/login" replace /> },
    ],
  },
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <RouterProvider router={Router} />
    </Provider>
  </StrictMode>,
)