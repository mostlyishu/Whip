
import { useState } from "react";
import {
  Link,
  Navigate,
} from "react-router-dom";

import {
  MailCheck,
  Mail,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import useAuth from "../hooks/useAuth";

import AuthLayout from "../layouts/AuthLayout";
import AuthField from "../components/auth/AuthField";
import AuthButton from "../components/auth/AuthButton";
import AuthLoading from "../components/auth/AuthLoading";

import { resendVerification } from "../services/auth";
import { getAuthErrorMessage } from "../utils/authErrors";

function VerifyEmailPage() {
    const [hasLinkError] = useState(() => {
        const search = new URLSearchParams(
            window.location.search
        );

        const hash = new URLSearchParams(
            window.location.hash.slice(1)
        );

        return Boolean(
            search.has("error") ||
            search.has("error_code") ||
            hash.has("error") ||
            hash.has("error_code")
        );
    });
  const {
    user,
    isLoading: isAuthLoading,
    isPasswordRecovery,
  } = useAuth();

  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    if (isLoading) return;

    setError("");
    setNotice(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a valid email address.");
      return;
    }

    setIsLoading(true);

    try {
      await resendVerification(email);

      setNotice({
        type: "success",
        message:
          "If verification is required, a new confirmation email will be sent.",
      });
    } catch (error) {
      setNotice({
        type: "error",
        message: getAuthErrorMessage(error),
      });
    } finally {
      setIsLoading(false);
    }
  }

  if (isPasswordRecovery) {
  return <Navigate to="/reset-password" replace />;
}

  const verified = Boolean(
  user?.email_confirmed_at &&
  !isPasswordRecovery &&
  !hasLinkError
);
if (isAuthLoading) {
  return <AuthLoading />;
}

if (isPasswordRecovery) {
  return <Navigate to="/reset-password" replace />;
}

  return (
    <AuthLayout>
      <div className="auth-card">
        <div className="auth-feature-icon">
          <MailCheck size={28} />
        </div>

        <header className="auth-card-header">
          <span className="auth-card-eyebrow">
            EMAIL VERIFICATION
          </span>

                  <h2>
                      {hasLinkError
                          ? "Verification link unavailable."
                          : verified
                              ? "You're verified."
                              : "Check your inbox."}
                  </h2>

                  <p>
                      {hasLinkError
                          ? "This verification link may be invalid, expired or already used. Request a new confirmation email."
                          : verified
                              ? "Your email is verified. Your Whip workspace is ready."
                              : "Verify your email to activate your account. Need another confirmation link?"}
                  </p>
        </header>

        {verified ? (
          <Link
            to="/"
            replace
            className="auth-submit-button"
          >
            Open your workspace
          </Link>
        ) : (
          <form
            className="auth-form"
            onSubmit={handleSubmit}
            noValidate
            aria-busy={isLoading}
          >
            <AuthField
              label="Email address"
              name="email"
              type="email"
              icon={Mail}
              placeholder="you@example.com"
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setError("");
                setNotice(null);
              }}
              error={error}
              disabled={isLoading}
              required
            />

            {notice && (
              <div
                className={`auth-notice auth-notice-${notice.type}`}
                role={notice.type === "error" ? "alert" : "status"}
              >
                {notice.type === "success" ? (
                  <CheckCircle2 size={18} />
                ) : (
                  <AlertCircle size={18} />
                )}

                <span>{notice.message}</span>
              </div>
            )}

            <AuthButton loading={isLoading}>
              Resend verification email
            </AuthButton>
          </form>
        )}

        {!verified && (
          <Link to="/login" className="auth-back-link">
            <ArrowLeft size={16} />
            Back to sign in
          </Link>
        )}
      </div>
    </AuthLayout>
  );
}

export default VerifyEmailPage;
