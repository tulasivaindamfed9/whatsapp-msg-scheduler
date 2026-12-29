
import { combineReducers, configureStore } from "@reduxjs/toolkit";

import scheduleReducer from "../features/schedules/scheduleSlice";
import recipientReducer from "../features/recipients/recipientSlice";
import historyReducer from "../features/history/historySlice";
import settingsReducer from "../features/settings/settingsSlice";
import authReducer from "../features/auth/authSlice";

// Combine all feature reducers into one root reducer.
const rootReducer = combineReducers({
  schedules: scheduleReducer,
  recipients: recipientReducer,
  history: historyReducer,
  settings: settingsReducer,
  auth: authReducer,
});

// Automatically infer the complete Redux state type.
export type RootState = ReturnType<typeof rootReducer>;

// Create the Redux store.
export const store = configureStore({
  reducer: rootReducer,
});

// Type for Redux dispatch.
export type AppDispatch = typeof store.dispatch;
