
import { Outlet, useNavigate } from "react-router-dom";
import { useState,useEffect } from "react";

import Sidebar from "../components/Sidebar";
import MobileNav from "../components/MobileNav";
import ThemeToggle from "../components/ThemeToggle";

import { useAppDispatch, useAppSelector } from "../app/hooks";
import { logoutUser } from "../features/auth/authSlice";
import { updateSettingsThunk } from "../features/settings/settingsSlice";

type Theme = "light" | "dark";

function AppLayout() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  /*
    Get the currently logged-in user from Redux.

    ProtectedRoute already makes sure a user is logged in,
    but we still read currentUser here because we need
    the user's ID and name.
  */
  const currentUser = useAppSelector(
    (state) => state.auth.currentUser,
  );

  /*
    Get the settings belonging to the currently logged-in user.

    settingsByUserId is an object like:

    {
      "user-1": {
        theme: "dark"
      },
      "user-2": {
        theme: "light"
      }
    }

    currentUser.id tells us which user's settings to use.
  */
  const userSettings = useAppSelector((state) =>
    currentUser
      ? state.settings.settingsByUserId[currentUser.id]
      : undefined,
  );

  /*
    Get the theme from the logged-in user's settings.

    If the user does not have saved settings yet,
    use light mode as the default.
  */
  const theme: Theme =
    userSettings?.theme === "dark" ? "dark" : "light";

   // Restore the sidebar state saved in the browser.
const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
  return localStorage.getItem("sidebarCollapsed") === "true";
});

// Save the sidebar state whenever it changes.
useEffect(() => {
  localStorage.setItem(
    "sidebarCollapsed",
    String(sidebarCollapsed),
  );
}, [sidebarCollapsed]);

  /*
    Logout:
      1. Clear the current user from Redux.
      2. Navigate back to the Login page.
  */
  const handleLogout = () => {
     // Remove the JWT token from browser storage.
  localStorage.removeItem("accessToken");
    dispatch(logoutUser());
    navigate("/", { replace: true });
  };

  
 /*
  Switch between light and dark themes.

  Update only the settings belonging to the logged-in user.
*/
const toggleTheme = () => {
  if (!currentUser) return;

  dispatch(
    updateSettingsThunk({
      userId: currentUser.id,
      settings: {
        theme: theme === "light" ? "dark" : "light",
      },
    }),
  );
};

  return (
    <div className="app" data-theme={theme}>
        <Sidebar
  collapsed={sidebarCollapsed}
  onToggle={() => setSidebarCollapsed((previous) => !previous)}
/>

      <div className="app-content">
        <header className="topbar">
          {/* Mobile brand */}
          <div className="mobile-brand">
            <div className="logo-mark">GM</div>

            <div>
              <strong>Good Morning</strong>
              <span>Scheduler</span>
            </div>
          </div>

          <div className="topbar-actions">
            {/* Theme toggle */}
            <ThemeToggle
              theme={theme}
              onToggle={toggleTheme}
            />

            {/* Logged-in user */}
            <div className="user-menu">
              <div
                className="profile-avatar"
                aria-label="User profile"
              >
                {currentUser
                  ? currentUser.name.charAt(0).toUpperCase()
                  : "?"}
              </div>

              <span className="user-name">
                {currentUser?.name}
              </span>

              <button
                type="button"
                className="logout-button"
                onClick={handleLogout}
              >
                Logout
              </button>
            </div>
          </div>
        </header>

        <main className="main-content">
          <Outlet />
        </main>
      </div>

      <MobileNav />
    </div>
  );
}

export default AppLayout;
