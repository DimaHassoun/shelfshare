/** Configures the application routes and mounts the React app with its providers. */
//imports
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
//redux store
import { Provider } from 'react-redux'
import { store } from "./Store/store.ts"
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
//pages
import MyLibraryPage from './pages/LibraryPage/MyLibraryPage.tsx'
import UserLibraryPage from './pages/LibraryPage/UserLibraryPage.tsx'
import ComponentDiscover from './pages/DiscoverPage/DiscoverPage.tsx'
import FullShelfPage from './pages/FullShelfPage/FullShelfPage.tsx'
import MyProfile from './pages/Profile/MyProfile.tsx'
import LoginSignUp from './pages/LoginSignupPage/LoginSignup.tsx'
import MyDetailsPage from './pages/UpdateMyDetailsPage/MyDetailsPage.tsx'
import OtherProfile from './pages/Profile/OthersProfile.tsx'
//frame component for pages
import Tamplet from './components/Tamplet/Tamplet.tsx'

const Router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      { path: "login-signup", element: <LoginSignUp /> },
      {
        // Use the shared layout as a parent route so its navbar and sidebar stay mounted as child routes change.
        element: <Tamplet />,
        children: [
          { index: true, element: <MyLibraryPage /> },
          { path: "library/shelf/:shelfId", element: <FullShelfPage /> },
          { path: "library/:username", element: <UserLibraryPage /> },
          { path: "discover", element: <ComponentDiscover /> },
          { path: "profile", element: <MyProfile /> },
          { path: "profile/details", element: <MyDetailsPage /> },
          { path: "profile/:username", element: <OtherProfile /> },
        ],
      },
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
