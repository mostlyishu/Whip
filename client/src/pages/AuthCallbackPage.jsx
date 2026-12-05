import { Link, Navigate } from "react-router-dom";
import { AlertCircle, ArrowLeft } from "lucide-react";

import useAuth from "../hooks/useAuth";
import AuthLayout from "../layouts/AuthLayout";
import AuthLoading from "../components/auth/AuthLoading";

function AuthCallbackPage() {
  const { isAuthenticated, isLoading } = useAuth();

  const searchParams = new URLSearchParams(
    window.location.search
  );

  const hashParams = new URLSearchParams(
    window.location.hash.slice(1)
  );

  const hasError =
    searchParams.has("error") ||
    searchParams.has("error_code") ||
    hashParams.has("error") ||
    hashParams.has("error_code");

  if (isLoading) {
    return <AuthLoading />;
  }

  if (isAuthenticated && !hasError) {
    return <Navigate to="/" replace />;
  }

  return (
    <AuthLayout>
      <div className="auth-card auth-callback-error">
        <div className="auth-callback-icon">
          <AlertCircle size={28} />
        </div>

        <header className="auth-card-header">
          <h2>Unable to sign in.</h2>

          <p>
            Authentication was cancelled or
            couldn't be completed. Please try again.
          </p>
        </header>

        <Link
          to="/login"
          replace
          className="auth-submit-button"
        >
          <ArrowLeft size={18} />
          Back to sign in
        </Link>
      </div>
    </AuthLayout>
  );
}

export default AuthCallbackPage;