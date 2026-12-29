import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../app/api";

export interface UserSettings {
  userId: string;
  country: string;
  countryCode: string;
  state: string | null;
  stateCode: string | null;
  timeZone: string;
  windowStart: string;
  windowEnd: string;
  skipHolidays: boolean;
  theme: "light" | "dark";
  createdAt: string;
  updatedAt: string;
}

// Fields that can be updated through the settings API.

export interface UpdateSettingsInput {
  country?: string;
  countryCode?: string;
  state?: string | null;
  stateCode?: string | null;
  timeZone?: string;
  skipHolidays?: boolean;
  theme?: "light" | "dark";
}


interface SettingsState {
  settingsByUserId: Record<string, UserSettings>;
  isLoading: boolean;
  error: string | null;
}

const initialState: SettingsState = {
  settingsByUserId: {},
  isLoading: false,
  error: null,
};

// Get settings for the logged-in user.
export const getSettingsThunk = createAsyncThunk<
  { userId: string; settings: UserSettings },
  string,
  { rejectValue: string }
>("settings/getSettings", async (userId, { rejectWithValue }) => {
  try {
    const response = await api.get("/settings");

    return {
      userId,
      settings: response.data.settings,
    };
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || "Failed to fetch settings",
    );
  }
});

// Update settings for the logged-in user.
export const updateSettingsThunk = createAsyncThunk<
  { userId: string; settings: UserSettings },
  { userId: string; settings: UpdateSettingsInput },
  { rejectValue: string }
>(
  "settings/updateSettings",
  async ({ userId, settings }, { rejectWithValue }) => {
    try {
      const response = await api.patch("/settings", settings);

      return {
        userId,
        settings: response.data.settings,
      };
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to update settings",
      );
    }
  },
);

const settingsSlice = createSlice({
  name: "settings",
  initialState,

  reducers: {
    clearSettingsError: (state) => {
      state.error = null;
    },
  },

  extraReducers: (builder) => {
    builder

      // Get settings
      .addCase(getSettingsThunk.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(getSettingsThunk.fulfilled, (state, action) => {
        state.isLoading = false;

        state.settingsByUserId[action.payload.userId] =
          action.payload.settings;
      })
      .addCase(getSettingsThunk.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || "Failed to fetch settings";
      })

      // Update settings
      .addCase(updateSettingsThunk.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(updateSettingsThunk.fulfilled, (state, action) => {
        state.isLoading = false;

        state.settingsByUserId[action.payload.userId] =
          action.payload.settings;
      })
      .addCase(updateSettingsThunk.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || "Failed to update settings";
      });
  },
});

export const { clearSettingsError } = settingsSlice.actions;

export default settingsSlice.reducer;