import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { Provider } from 'react-redux'
import { store } from "./Store/store.ts"
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import type { UserIdBrand } from './types/brand.ts'
import ComponentLibraryPage from './pages/LibraryPage/ComponentLibraryPage.tsx'
import ComponentDiscover from './pages/DiscoverPage/ComponentDiscover.tsx'
import TampletPage from './components/TampletPage/TampletPage.tsx'
import FullShelfPage from './pages/FullShelfPage/FullShelfPage.tsx'
import MyProfile from './pages/Profile/MyProfile.tsx'
import LoginSignUp from './pages/LoginSignupPage/LoginSignup.tsx'
import MyDetailsPage from './pages/UpdateMyDetailsPage/MyDetailsPage.tsx'
import OtherProfile from './pages/Profile/OthersProfile.tsx'

const me = "1" as UserIdBrand;
const Router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      { path: "login-signup", element: <LoginSignUp /> },
      { index: true, element: <TampletPage> <ComponentLibraryPage UserId={me} /></TampletPage>  },
      { path: "library/shelf/:shelfId", element: <TampletPage><FullShelfPage  /></TampletPage> },
      { path: "library/:username", element: <TampletPage><ComponentLibraryPage /></TampletPage> },
      { path: "discover", element: <TampletPage><ComponentDiscover /></TampletPage> },
      { path: "profile", element: <TampletPage><MyProfile profileUserId={me} /></TampletPage> },
      { path: "profile/details", element: <TampletPage><MyDetailsPage /> </TampletPage> },
      { path: "profile/:username", element: <TampletPage><OtherProfile /></TampletPage> },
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
