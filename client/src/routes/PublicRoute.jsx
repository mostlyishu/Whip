import {
  Navigate,
  Outlet,
} from "react-router-dom";

import useAuth from "../hooks/useAuth";
import AuthLoading from "../components/auth/AuthLoading";

function PublicRoute() {
  const {
    isAuthenticated,
    isLoading,
    isPasswordRecovery,
  } = useAuth();

  if (isLoading) {
    return <AuthLoading />;
  }

  if (isPasswordRecovery) {
    return (
      <Navigate to="/reset-password" replace />
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

export default PublicRoute;