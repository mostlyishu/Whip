
import { useState } from "react";
import { Link } from "react-router-dom";

import {
  Mail,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import AuthLayout from "../layouts/AuthLayout";
import AuthField from "../components/auth/AuthField";
import AuthButton from "../components/auth/AuthButton";

import {
  requestPasswordReset,
} from "../services/auth";

import {
  getAuthErrorMessage,
} from "../utils/authErrors";

function ForgotPasswordPage() {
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
      await requestPasswordReset(email);

      setNotice({
        type: "success",
        message:
          "If an account exists for this email, you'll receive a password reset link shortly.",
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

  return (
    <AuthLayout>
      <div className="auth-card">
        <div className="auth-feature-icon">
          <Mail size={26} />
        </div>

        <header className="auth-card-header">
          <span className="auth-card-eyebrow">
            ACCOUNT RECOVERY
          </span>

          <h2>Forgot your password?</h2>

          <p>
            We'll send you a secure link to reset
            your password.
          </p>
        </header>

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
            Send reset link
          </AuthButton>
        </form>

        <Link to="/login" className="auth-back-link">
          <ArrowLeft size={16} />
          Back to sign in
        </Link>
      </div>
    </AuthLayout>
  );
}

export default ForgotPasswordPage;
