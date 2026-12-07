import {
  Navigate,
  Outlet,
  useLocation,
} from "react-router-dom";

import useAuth from "../hooks/useAuth";
import AuthLoading from "../components/auth/AuthLoading";

function ProtectedRoute() {
  const {
    isAuthenticated,
    isLoading,
    isPasswordRecovery,
  } = useAuth();

  const location = useLocation();

  if (isLoading) {
    return <AuthLoading />;
  }

  if (isPasswordRecovery) {
    return (
      <Navigate to="/reset-password" replace />
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  return <Outlet />;
}

export default ProtectedRoute;