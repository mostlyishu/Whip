
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  LockKeyhole,
  AlertCircle,
  ArrowLeft,
} from "lucide-react";

import useAuth from "../hooks/useAuth";

import AuthLayout from "../layouts/AuthLayout";
import AuthField from "../components/auth/AuthField";
import AuthButton from "../components/auth/AuthButton";
import AuthLoading from "../components/auth/AuthLoading";

import { updatePassword } from "../services/auth";
import { getAuthErrorMessage } from "../utils/authErrors";

function ResetPasswordPage() {
  const {
    isLoading: isAuthLoading,
    isAuthenticated,
    isPasswordRecovery,
    signOut,
  } = useAuth();

  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const [passwordUpdated, setPasswordUpdated] =
    useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    if (
      isLoading ||
      !isAuthenticated ||
      !isPasswordRecovery
    ) return;

    setNotice("");

    const nextErrors = {};

    if (!passwordUpdated) {
      if (password.length < 8) {
        nextErrors.password =
          "Use at least 8 characters.";
      }

      if (password !== confirmPassword) {
        nextErrors.confirmPassword =
          "Passwords do not match.";
      }

      setErrors(nextErrors);

      if (Object.keys(nextErrors).length > 0) return;
    }

    setIsLoading(true);

    try {
      if (!passwordUpdated) {
        await updatePassword(password);

        setPasswordUpdated(true);
        setPassword("");
        setConfirmPassword("");
      }

      await signOut();

      navigate("/login", {
        replace: true,
        state: { passwordReset: true },
      });
    } catch (error) {
      setNotice(getAuthErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }

  if (isAuthLoading) {
    return <AuthLoading />;
  }

  if (!isAuthenticated || !isPasswordRecovery) {
    return (
      <AuthLayout>
        <div className="auth-card">
          <div className="auth-callback-icon">
            <AlertCircle size={28} />
          </div>

          <header className="auth-card-header">
            <h2>Recovery link unavailable.</h2>

            <p>
              This link may be invalid, expired,
              or already used. Request a new
              password reset link.
            </p>
          </header>

          <Link
            to="/forgot-password"
            className="auth-submit-button"
          >
            Request a new link
          </Link>

          <Link to="/login" className="auth-back-link">
            <ArrowLeft size={16} />
            Back to sign in
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <div className="auth-card">
        <div className="auth-feature-icon">
          <LockKeyhole size={26} />
        </div>

        <header className="auth-card-header">
          <span className="auth-card-eyebrow">
            SECURE YOUR ACCOUNT
          </span>

          <h2>
            {passwordUpdated
              ? "Password updated."
              : "A fresh start."}
          </h2>

          <p>
            {passwordUpdated
              ? "Sign out to finish account recovery."
              : "Choose a new password for your Whip workspace."}
          </p>
        </header>

        <form
          className="auth-form"
          onSubmit={handleSubmit}
          noValidate
          aria-busy={isLoading}
        >
          {!passwordUpdated && (
            <>
              <AuthField
                label="New password"
                name="password"
                type="password"
                icon={LockKeyhole}
                placeholder="Enter new password"
                autoComplete="new-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setErrors({});
                  setNotice("");
                }}
                error={errors.password}
                disabled={isLoading}
                required
              />

              <AuthField
                label="Confirm password"
                name="confirmPassword"
                type="password"
                icon={LockKeyhole}
                placeholder="Repeat password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => {
                  setConfirmPassword(event.target.value);
                  setErrors((current) => ({
                    ...current,
                    confirmPassword: undefined,
                  }));
                }}
                error={errors.confirmPassword}
                disabled={isLoading}
                required
              />
            </>
          )}

          {notice && (
            <div
              className="auth-notice auth-notice-error"
              role="alert"
            >
              <AlertCircle size={18} />
              <span>{notice}</span>
            </div>
          )}

          <AuthButton loading={isLoading}>
            {passwordUpdated
              ? "Finish recovery"
              : "Update password"}
          </AuthButton>
        </form>
      </div>
    </AuthLayout>
  );
}

export default ResetPasswordPage;
