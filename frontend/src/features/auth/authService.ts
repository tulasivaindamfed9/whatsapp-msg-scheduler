// The service file keeps API request code separate from Redux and React pages

import api from "../../app/api";

export interface User {
  id: string;
  name: string;
  email: string;
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
}

export interface LoginData {
  email: string;
  password: string;
}

// Register a new user.
export const registerApi = async (data: RegisterData) => {
  const response = await api.post("/auth/register", data);
  return response.data;
};

// Login an existing user.
export const loginApi = async (data: LoginData) => {
  const response = await api.post("/auth/login", data);
  return response.data;
};

// Get the currently logged-in user.
export const getMeApi = async () => {
  const response = await api.get("/auth/me");
  return response.data;
};