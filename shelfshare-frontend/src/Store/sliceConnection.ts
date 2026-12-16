import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "./store.ts";

/** online = normal, offline = the server does not answer, recovered = it answered again (shown briefly). */
export type ConnectionStatus = "online" | "offline" | "recovered";

const initialState: { status: ConnectionStatus } = { status: "online" };

const slice = createSlice({
  name: "connection",
  initialState,
  reducers: {
    /** true = the server answered (any HTTP status), false = fetch failed with no answer. */
    connectionReported: (state, action: PayloadAction<boolean>) => {
      if (!action.payload) {
        state.status = "offline";
      } else if (state.status === "offline") {
        state.status = "recovered";
      }
    },
    /** Called by the banner after it showed "Back online" for a moment. */
    recoveredShown: (state) => {
      if (state.status === "recovered") state.status = "online";
    },
  },
});

export const { connectionReported, recoveredShown } = slice.actions;
export default slice.reducer;

export const selectConnectionStatus = (state: RootState) => state.connection.status;