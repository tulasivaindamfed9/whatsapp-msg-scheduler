import { Navigate, Outlet, useLocation } from "react-router-dom";

import { useAppSelector } from "../app/hooks";

function ProtectedRoute() {
  const location = useLocation();

  const { isAuthenticated, token, isCheckingAuth } =
    useAppSelector((state) => state.auth);

  // Wait while the saved token is being verified.
  if (token && (isCheckingAuth || !isAuthenticated)) {
    return <p>Checking your login...</p>;
  }

  // Redirect users without a valid login to Home.
  if (!isAuthenticated) {
    return (
      <Navigate
        to="/"
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  return <Outlet />;
}

export default ProtectedRoute;