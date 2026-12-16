import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { putUserFullName } from "../api/userApi.ts";
import { toUiError, type UiError } from "../api/http.ts";
import type { MyUserDto, UpdateFullNameDto } from "../api/dto.ts";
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

export const updateUserFullName = createAsyncThunk<
  MyUserDto,
  UpdateFullNameDto,
  { state: RootState; rejectValue: UiError }
>(
  "usersProfile/updateFullName",
  async (body, { rejectWithValue }) => {
    try {
      return await putUserFullName(body);
    } catch (error) {
      return rejectWithValue(toUiError(error));
    }
  },
);

const slice = createSlice({
  name: "usersProfile",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(updateUserFullName.pending, (state) => {
        state.pending = true;
        state.error = null;
      })
      .addCase(updateUserFullName.fulfilled, (state) => {
        state.pending = false;
        state.error = null;
      })
      .addCase(updateUserFullName.rejected, (state, action) => {
        state.pending = false;
        state.error = action.payload ?? SERVER_ERROR;
      });
  },
});

export default slice.reducer;
export const selectUsersProfile = (state: RootState) => state.usersProfile;