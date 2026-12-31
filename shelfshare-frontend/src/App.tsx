/**Created By Dima H App BookShelf*/

import { Outlet } from "react-router-dom";
import ToastViewport from "./components/ToastViewport/ToastViewport.tsx";
import ConnectionBanner from "./components/ConnectionBanner/ConnectionBanner.tsx";
import useRouteAccessibility from "./hooks/useRouteAccessibility.ts";
import LiveAnnouncer from "./components/LiveAnnouncer/LiveAnnouncer.tsx";

function App() {
  useRouteAccessibility();
  return (
    <>
      <LiveAnnouncer />
      <Outlet />
      <ToastViewport />
      <ConnectionBanner />
    </>
  );
}

export default App;