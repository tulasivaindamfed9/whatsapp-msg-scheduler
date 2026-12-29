
import { type FormEvent, useState,useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { useAppDispatch, useAppSelector } from "../../app/hooks";
import {
  loginThunk,
  clearAuthError,
  
} from "../../features/auth/authSlice";

import { getSettingsThunk } from "../../features/settings/settingsSlice";


import "./AuthPage.css";

function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const {
  isLoading,
  error,
  token,
  isAuthenticated,
 
  isCheckingAuth,
} = useAppSelector((state) => state.auth);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");



// Redirect users who are already logged in.
useEffect(() => {
  if (isAuthenticated) {
    navigate("/dashboard", { replace: true });
  }
}, [isAuthenticated, navigate]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    dispatch(clearAuthError());

    try {
      // Send login details to the backend.
      const result = await dispatch(
        loginThunk({
          email: email.trim().toLowerCase(),
          password,
        }),
      ).unwrap();

      // Create default settings using the actual backend user ID.
      // dispatch(initializeUserSettings(result.user.id));
      dispatch(getSettingsThunk(result.user.id));

      // Return to the page the user originally requested.
      const from = (location.state as { from?: string } | null)?.from;

      navigate(from || "/dashboard");
    } catch {
      // The error message is stored in the Redux auth state.
    }
  };

  // Show a loading message while checking the saved token.
  if (token && isCheckingAuth) {
  return <p>Checking your login...</p>;
}

if (isAuthenticated) {
  return <p>Opening your dashboard...</p>;
}

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <Link to="/" className="auth-logo">
            Good Morning Scheduler
          </Link>

          <h1>Welcome back</h1>

          <p>Login to manage your Good Morning schedules.</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="login-email">Email</label>

            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter your email"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="login-password">Password</label>

            <input
              id="login-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              required
            />
          </div>

          {error && <p className="auth-error">{error}</p>}

          <button
            type="submit"
            className="primary-button auth-submit"
            disabled={isLoading}
          >
            {isLoading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="auth-footer">
          Don't have an account?{" "}
          <Link to="/register">Create an account</Link>
        </p>
      </div>
    </div>
  );
}

export default LoginPage;
