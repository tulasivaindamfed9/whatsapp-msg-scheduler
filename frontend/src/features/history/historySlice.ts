import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../app/api";

export type HistoryStatus =
  | "PENDING"
  | "PROCESSING"
  | "ACCEPTED"
  | "SENT"
  | "DELIVERED"
  | "READ"
  | "FAILED"
  | "SKIPPED";

export interface HistoryItem {
  id: string;
  scheduleId: string | null;
  recipientId: string | null;
  message: string;
  recipientName: string;
  recipientPhone: string;
  scheduledFor: string;
  status: HistoryStatus;
  sentAt: string | null;
  errorMessage: string | null;
  createdAt: string;
}

interface HistoryPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

interface HistoryState {
  items: HistoryItem[];
  pagination: HistoryPagination;
  isLoading: boolean;
  error: string | null;
}

interface GetHistoryInput {
  page: number;
  limit: number;
  status?: HistoryStatus;
}

const initialState: HistoryState = {
  items: [],
  pagination: {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  },
  isLoading: false,
  error: null,
};

// Fetch message history from the backend.
export const getHistoryThunk = createAsyncThunk<
  {
    items: HistoryItem[];
    pagination: HistoryPagination;
  },
  GetHistoryInput,
  { rejectValue: string }
>(
  "history/getHistory",
  async ({ page, limit, status }, { rejectWithValue }) => {
    try {
      const response = await api.get("/history", {
        params: { page, limit, status },
      });

      return {
        items: response.data.history,
        pagination: response.data.pagination,
      };
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message ||
          "Failed to fetch message history.",
      );
    }
  },
);

const historySlice = createSlice({
  name: "history",
  initialState,
  reducers: {
    clearHistory: (state) => {
      state.items = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(getHistoryThunk.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(getHistoryThunk.fulfilled, (state, action) => {
        state.isLoading = false;
        state.items = action.payload.items;
        state.pagination = action.payload.pagination;
      })
      .addCase(getHistoryThunk.rejected, (state, action) => {
        state.isLoading = false;
        state.error =
          action.payload || "Failed to fetch message history.";
      });
  },
});

export const { clearHistory } = historySlice.actions;

export default historySlice.reducer;