import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";

import { registerApi, loginApi, getMeApi } from "./authService";

import type { User, RegisterData, LoginData } from "./authService";

// Redux authentication state.
interface AuthState {
  currentUser: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isCheckingAuth: boolean;
  error: string | null;
}

const initialState: AuthState = {
  currentUser: null,
  token: localStorage.getItem("accessToken"),
  isAuthenticated: false,
  isLoading: false,
  isCheckingAuth: false,
  error: null,
};

// Get a readable error message from Axios.
const getErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message || "Something went wrong";
  }

  return "Something went wrong";
};

// Register a new user.
export const registerThunk = createAsyncThunk<
  User,
  RegisterData,
  { rejectValue: string }
>("auth/register", async (data, { rejectWithValue }) => {
  try {
    const response = await registerApi(data);
    return response.user as User;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// Login an existing user.
export const loginThunk = createAsyncThunk<
  { user: User; token: string },
  LoginData,
  { rejectValue: string }
>("auth/login", async (data, { rejectWithValue }) => {
  try {
    const response = await loginApi(data);

    // Save the JWT token for future API requests.
    localStorage.setItem("accessToken", response.token);

    return {
      user: response.user as User,
      token: response.token as string,
    };
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// Restore the user when the page is refreshed.
// getMeThunk checks whether the saved JWT is still valid.
export const getMeThunk = createAsyncThunk<User, void, { rejectValue: string }>(
  "auth/getMe",
  async (_, { rejectWithValue }) => {
    try {
      const response = await getMeApi();
      return response.user as User;
    } catch (error) {
      // The token may be invalid or expired.
      localStorage.removeItem("accessToken");

      return rejectWithValue(getErrorMessage(error));
    }
  },
  {
  condition: (_, { getState }) => {
    const state = getState() as { auth: AuthState };

    return !state.auth.isCheckingAuth;
  },
}
);
const authSlice = createSlice({
  name: "auth",
  initialState,

  reducers: {
    logoutUser: (state) => {
      state.currentUser = null;
      state.token = null;
      state.isAuthenticated = false;
      state.isCheckingAuth = false;
      state.isLoading = false;
      state.error = null;
    },
    clearAuthError: (state) => {
      state.error = null;
    },
  },

  extraReducers: (builder) => {
    builder
      // Registration
      .addCase(registerThunk.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(registerThunk.fulfilled, (state) => {
        state.isLoading = false;
      })
      .addCase(registerThunk.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || "Registration failed";
      })

      // Login
      .addCase(loginThunk.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(loginThunk.fulfilled, (state, action) => {
        state.isLoading = false;
        state.currentUser = action.payload.user;
        state.token = action.payload.token;
        state.isAuthenticated = true;
      })
      .addCase(loginThunk.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || "Login failed";
      })

      // Restore authentication
      .addCase(getMeThunk.pending, (state) => {
        state.isCheckingAuth = true;
      })
      .addCase(getMeThunk.fulfilled, (state, action) => {
        state.isCheckingAuth = false;
        state.currentUser = action.payload;
        state.isAuthenticated = true;
      })
      .addCase(getMeThunk.rejected, (state) => {
        state.isCheckingAuth = false;
        state.currentUser = null;
        state.token = null;
        state.isAuthenticated = false;
      });
  },
});

export const { logoutUser, clearAuthError } = authSlice.actions;

export default authSlice.reducer;
