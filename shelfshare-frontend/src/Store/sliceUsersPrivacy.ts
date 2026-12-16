import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { putUserPrivacy } from "../api/userApi.ts";
import { toUiError, type UiError } from "../api/http.ts";
import type { MyUserDto, PrivacyUpdateDto } from "../api/dto.ts";
import type { RootState } from "./store.ts";

type State = {
  pending: boolean;
  error: UiError | null;
};

const SERVER_ERROR: UiError = { kind: "server", message: "Something went wrong on our side." };

const initialState: State = {
  pending: false,
  error: null,
};

export const updateUserPrivacy = createAsyncThunk<MyUserDto, PrivacyUpdateDto, { state: RootState; rejectValue: UiError }>(
  "usersPrivacy/updatePrivacy",
  async (body, { rejectWithValue }) => {
    try {
      return await putUserPrivacy(body);
    } catch (error) {
      return rejectWithValue(toUiError(error));
    }
  },
);

const slice = createSlice({
  name: "usersPrivacy",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(updateUserPrivacy.pending, (state) => {
        state.pending = true;
        state.error = null;
      })
      .addCase(updateUserPrivacy.fulfilled, (state) => {
        state.pending = false;
        state.error = null;
      })
      .addCase(updateUserPrivacy.rejected, (state, action) => {
        state.pending = false;
        state.error = action.payload ?? SERVER_ERROR;
      });
  },
});

export default slice.reducer;
export const selectUsersPrivacy=(state: RootState)=>state.usersPrivacy;