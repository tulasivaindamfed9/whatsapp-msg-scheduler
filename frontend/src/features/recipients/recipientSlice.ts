import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../app/api";

export interface Recipient {
  id: string;
  name: string;
  countryCode: string;
  phone: string;
  createdAt: string;
  updatedAt: string;
}

interface RecipientState {
  recipients: Recipient[];
  isLoading: boolean;
  error: string | null;
}

const initialState: RecipientState = {
  recipients: [],
  isLoading: false,
  error: null,
};

// Get all recipients belonging to the logged-in user.
export const getRecipientsThunk = createAsyncThunk(
  "recipients/getRecipients",
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get("/recipients");
      return response.data.recipients as Recipient[];
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to load recipients",
      );
    }
  },
);

// Add a new recipient.
export const addRecipientThunk = createAsyncThunk(
  "recipients/addRecipient",
  async (
    data: { name: string; countryCode: string; phone: string },
    { rejectWithValue },
  ) => {
    try {
      const response = await api.post("/recipients", data);
      return response.data.recipient as Recipient;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to add recipient",
      );
    }
  },
);

// Update an existing recipient.
export const updateRecipientThunk = createAsyncThunk(
  "recipients/updateRecipient",
  async (
    data: {
      recipientId: string;
      name: string;
      countryCode: string;
      phone: string;
    },
    { rejectWithValue },
  ) => {
    try {
      const response = await api.patch(
        `/recipients/${data.recipientId}`,
        {
          name: data.name,
          countryCode: data.countryCode,
          phone: data.phone,
        },
      );

      return response.data.recipient as Recipient;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to update recipient",
      );
    }
  },
);

// Delete a recipient.
export const deleteRecipientThunk = createAsyncThunk(
  "recipients/deleteRecipient",
  async (recipientId: string, { rejectWithValue }) => {
    try {
      await api.delete(`/recipients/${recipientId}`);
      return recipientId;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to delete recipient",
      );
    }
  },
);

const recipientSlice = createSlice({
  name: "recipients",
  initialState,
  reducers: {
    clearRecipientError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Get recipients
      .addCase(getRecipientsThunk.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(getRecipientsThunk.fulfilled, (state, action) => {
        state.isLoading = false;
        state.recipients = action.payload;
      })
      .addCase(getRecipientsThunk.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })

      // Add recipient
      .addCase(addRecipientThunk.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(addRecipientThunk.fulfilled, (state, action) => {
        state.recipients.unshift(action.payload);
      })
      .addCase(addRecipientThunk.rejected, (state, action) => {
        state.error = action.payload as string;
      })

      // Delete recipient
      .addCase(deleteRecipientThunk.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(deleteRecipientThunk.fulfilled, (state, action) => {
        state.recipients = state.recipients.filter(
          (recipient) => recipient.id !== action.payload,
        );
      })
      .addCase(deleteRecipientThunk.rejected, (state, action) => {
        state.error = action.payload as string;
      })

      // Update recipient
.addCase(updateRecipientThunk.pending, (state) => {
      state.isLoading = true;
      state.error = null;
    })
.addCase(updateRecipientThunk.fulfilled, (state, action) => {
  const index = state.recipients.findIndex(
    (recipient) => recipient.id === action.payload.id,
  );

  if (index !== -1) {
    state.recipients[index] = action.payload;
  }
})
.addCase(updateRecipientThunk.rejected, (state, action) => {
  state.error = action.payload as string;
});
  },
});

export const { clearRecipientError } = recipientSlice.actions;

export default recipientSlice.reducer;