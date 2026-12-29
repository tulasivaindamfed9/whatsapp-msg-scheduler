import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../app/api";

// One recipient attached to a schedule.
export interface ScheduleRecipient {
  id: string;
  name: string;
  countryCode: string;
  phone: string;
}

// Schedule data returned by the backend.
export interface Schedule {
  id: string;
  message: string;
  windowStart: string;
  windowEnd: string;
  timeZone: string;
  isActive: boolean;
  nextRunAt: string | null;
  lastRunAt: string | null;
  createdAt: string;
  updatedAt: string;
  recipients: ScheduleRecipient[];
  excludedDates: string[];
}

// Data required to create a schedule.
export interface CreateScheduleInput {
  message: string;
  windowStart: string;
  windowEnd: string;
  timeZone: string;
  recipientIds: string[];
  excludedDates: string[];
  isActive?: boolean;
}

// Data that can be updated.
export interface UpdateScheduleInput {
  message?: string;
  windowStart?: string;
  windowEnd?: string;
  timeZone?: string;
  recipientIds?: string[];
  excludedDates?: string[];
  isActive?: boolean;
}

interface ScheduleState {
  schedules: Schedule[];
  isLoading: boolean;
  error: string | null;
}

const initialState: ScheduleState = {
  schedules: [],
  isLoading: false,
  error: null,
};

// Get all schedules belonging to the logged-in user.
export const getSchedulesThunk = createAsyncThunk<
  Schedule[],
  void,
  { rejectValue: string }
>("schedules/getSchedules", async (_, { rejectWithValue }) => {
  try {
    const response = await api.get("/schedules");
    return response.data.schedules;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || "Failed to fetch schedules",
    );
  }
});

// Create a new schedule.
export const addScheduleThunk = createAsyncThunk<
  Schedule,
  CreateScheduleInput,
  { rejectValue: string }
>("schedules/addSchedule", async (scheduleData, { rejectWithValue }) => {
  try {
    const response = await api.post("/schedules", scheduleData);
    return response.data.schedule;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || "Failed to create schedule",
    );
  }
});

// Update an existing schedule.
export const updateScheduleThunk = createAsyncThunk<
  Schedule,
  { scheduleId: string; data: UpdateScheduleInput },
  { rejectValue: string }
>("schedules/updateSchedule", async ({ scheduleId, data }, { rejectWithValue }) => {
  try {
    const response = await api.patch(`/schedules/${scheduleId}`, data);
    return response.data.schedule;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || "Failed to update schedule",
    );
  }
});

// Delete a schedule.
export const deleteScheduleThunk = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>("schedules/deleteSchedule", async (scheduleId, { rejectWithValue }) => {
  try {
    await api.delete(`/schedules/${scheduleId}`);
    return scheduleId;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || "Failed to delete schedule",
    );
  }
});

const scheduleSlice = createSlice({
  name: "schedules",
  initialState,
  reducers: {
    clearScheduleError: (state) => {
      state.error = null;
    },
  },

  extraReducers: (builder) => {
    builder

      // Get schedules
      .addCase(getSchedulesThunk.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(getSchedulesThunk.fulfilled, (state, action) => {
        state.isLoading = false;
        state.schedules = action.payload;
      })
      .addCase(getSchedulesThunk.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || "Failed to fetch schedules";
      })

      // Add schedule
      .addCase(addScheduleThunk.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(addScheduleThunk.fulfilled, (state, action) => {
        state.isLoading = false;
        state.schedules.unshift(action.payload);
      })
      .addCase(addScheduleThunk.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || "Failed to create schedule";
      })

      // Update schedule
      .addCase(updateScheduleThunk.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(updateScheduleThunk.fulfilled, (state, action) => {
        state.isLoading = false;

        const index = state.schedules.findIndex(
          (schedule) => schedule.id === action.payload.id,
        );

        if (index !== -1) {
          state.schedules[index] = action.payload;
        }
      })
      .addCase(updateScheduleThunk.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || "Failed to update schedule";
      })

      // Delete schedule
      .addCase(deleteScheduleThunk.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(deleteScheduleThunk.fulfilled, (state, action) => {
        state.isLoading = false;

        state.schedules = state.schedules.filter(
          (schedule) => schedule.id !== action.payload,
        );
      })
      .addCase(deleteScheduleThunk.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || "Failed to delete schedule";
      });
  },
});

export const { clearScheduleError } = scheduleSlice.actions;

export default scheduleSlice.reducer;