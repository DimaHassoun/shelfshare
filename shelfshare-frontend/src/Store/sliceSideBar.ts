/* *Created By Dima H App BookShelf */
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "./store.ts";

const initialState = {
  isCollapsed: true,
};

const sidebarSlice = createSlice({
  name: "sidebar",
  initialState,
  reducers: {
    setSidebarCollapsed: (state, action: PayloadAction<boolean>) => {
      state.isCollapsed = action.payload;
    },
  },
});

export const { setSidebarCollapsed } = sidebarSlice.actions;
export default sidebarSlice.reducer;

export const selectIsSidbarCollapsed = (state: RootState) => state.sidebar.isCollapsed;
