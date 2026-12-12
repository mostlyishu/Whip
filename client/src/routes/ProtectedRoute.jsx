
import {
  Navigate,
  Outlet,
  useLocation,
} from "react-router-dom";

import useAuth from "../hooks/useAuth";

import AuthLoading from "../components/auth/AuthLoading";

function ProtectedRoute() {
  const {
    user,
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
      <Navigate
        to="/reset-password"
        replace
      />
    );
  }

  if (!isAuthenticated || !user?.id) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  return <Outlet key={user.id} />;
}

export default ProtectedRoute;
