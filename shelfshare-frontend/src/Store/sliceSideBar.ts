/* *Created By Dima H App BookShelf */
import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  isCollapsed: true,
};

const sidebarSlice = createSlice({
  name: "sidebar",
  initialState,
  reducers: {
    toggleSidebar: (state) => {
      state.isCollapsed = !state.isCollapsed;
    },
    setSidebarCollapsed: (state, action: { payload: boolean }) => {
      state.isCollapsed = action.payload;
    },
  },
});

export const { toggleSidebar, setSidebarCollapsed } = sidebarSlice.actions;
export default sidebarSlice.reducer;

export const selectIsSidbarCollapsed=(state: any)=>state.sidebar.isCollapsed;
