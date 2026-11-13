/**Created By Dima H App BookShelf*/

import { Outlet } from "react-router-dom";
import ToastViewport from "./components/ToastViewport/ToastViewport.tsx";

function App() {
  return (
    <>
      <Outlet />
      <ToastViewport />
    </>
  );
}

export default App;