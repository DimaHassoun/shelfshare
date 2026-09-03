import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { Provider } from 'react-redux'
import { store } from "./Store/store.ts"
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import LibraryPage from './pages/LibraryPage/LibraryPage.tsx'
import type { UserIdBrand } from './types/brand.ts'
import ComponentDiscover from './pages/DiscoverPage/ComponentDiscover.tsx'
import TampletPage from './pages/TampletPage/TampletPage.tsx'
import FullShelfPage from './pages/FullShelfPage/FullShelfPage.tsx'
import MyProfile from './pages/MyProfile/MyProfile.tsx'

const me = "1" as UserIdBrand;
const Router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      { index: true, element: <LibraryPage UserId={me} /> },
      { path: "library/shelf/:shelfId", element: <TampletPage><FullShelfPage  /></TampletPage> },
      { path: "library/:username", element: <LibraryPage /> },
      { path: "discover", element: <TampletPage><ComponentDiscover /></TampletPage> },
      { path: "profile", element: <TampletPage><MyProfile profileUserId={me} /></TampletPage> },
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
