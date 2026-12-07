
import { useState } from "react";
import {
  Link,
  useNavigate,
  useLocation,
} from "react-router-dom";

import {
  Mail,
  LockKeyhole,
  UserRound,
  Info,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

import {
  signUp,
  signIn,
  signInWithGoogle,
} from "../../services/auth";

import { getAuthErrorMessage } from "../../utils/authErrors";

import AuthField from "./AuthField";
import AuthButton from "./AuthButton";
import AuthDivider from "./AuthDivider";
import GoogleButton from "./GoogleButton";

function AuthForm({ mode = "login" }) {
  const isSignup = mode === "signup";
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({
    displayName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState(() =>
    location.state?.passwordReset
      ? {
        type: "success",
        message:
          "Password updated successfully. Sign in with your new password.",
      }
      : null
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] =
    useState(false);

  const isBusy = isLoading || isGoogleLoading;

  function updateField(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));

    setErrors((current) => ({
      ...current,
      [name]: undefined,

      ...(name === "password"
        ? { confirmPassword: undefined }
        : {}),
    }));

    setNotice(null);
  }

  function validateForm() {
    const nextErrors = {};

    if (isSignup) {
      if (!form.displayName.trim()) {
        nextErrors.displayName =
          "Please enter your name.";
      } else if (form.displayName.trim().length > 100) {
        nextErrors.displayName =
          "Name must not exceed 100 characters.";
      }
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        form.email.trim()
      )
    ) {
      nextErrors.email = "Enter a valid email address.";
    }

    if (!form.password) {
      nextErrors.password = "Please enter your password.";
    } else if (isSignup && form.password.length < 8) {
      nextErrors.password = "Use at least 8 characters.";
    }

    if (
      isSignup &&
      form.confirmPassword !== form.password
    ) {
      nextErrors.confirmPassword =
        "Passwords do not match.";
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (isBusy) return;

    setNotice(null);

    if (!validateForm()) return;

    setIsLoading(true);

    try {
      if (isSignup) {
        const data = await signUp({
          displayName: form.displayName,
          email: form.email,
          password: form.password,
        });

        if (data.session) {
          navigate("/", { replace: true });
          return;
        }

        setNotice({
          type: "success",
          message:
            "If registration is available for this email, you'll receive a confirmation link. Check your inbox.",
        });

        setForm((current) => ({
          ...current,
          password: "",
          confirmPassword: "",
        }));
      } else {
        await signIn({
          email: form.email,
          password: form.password,
        });

        navigate("/", { replace: true });
      }
   } catch (error) {
  setNotice({
    type: "error",
    message: getAuthErrorMessage(error),
    code: error?.code,
  });
} finally {
  setIsLoading(false);
}
  }

  async function handleGoogleSignIn() {
    if (isBusy) return;

    setNotice(null);
    setIsGoogleLoading(true);

    try {
      await signInWithGoogle();
    } catch (error) {
      setNotice({
        type: "error",
        message: getAuthErrorMessage(error),
      });

      setIsGoogleLoading(false);
    }
  }

  return (
    <div className="auth-card">
      <header className="auth-card-header">
        <span className="auth-card-eyebrow">
          {isSignup ? "GET STARTED" : "YOUR WORKSPACE"}
        </span>

        <h2>
          {isSignup
            ? "Create your account."
            : "Welcome back."}
        </h2>

        <p>
          {isSignup
            ? "Make space for your next big idea."
            : "Continue to your Whip workspace."}
        </p>
      </header>

      <GoogleButton
        onClick={handleGoogleSignIn}
        loading={isGoogleLoading}
        disabled={isBusy}
      />

      <AuthDivider />

      <form
        className="auth-form"
        onSubmit={handleSubmit}
        noValidate
        aria-busy={isBusy}
      >
        {isSignup && (
          <AuthField
            label="Full name"
            name="displayName"
            icon={UserRound}
            placeholder="Your name"
            autoComplete="name"
            value={form.displayName}
            onChange={updateField}
            error={errors.displayName}
            disabled={isBusy}
            required
          />
        )}

        <AuthField
          label="Email address"
          name="email"
          type="email"
          icon={Mail}
          placeholder="you@example.com"
          autoComplete="email"
          value={form.email}
          onChange={updateField}
          error={errors.email}
          disabled={isBusy}
          required
        />

        <AuthField
          label="Password"
          name="password"
          type="password"
          icon={LockKeyhole}
          placeholder={
            isSignup
              ? "Create a password"
              : "Enter your password"
          }
          autoComplete={
            isSignup
              ? "new-password"
              : "current-password"
          }
          value={form.password}
          onChange={updateField}
          error={errors.password}
          disabled={isBusy}
          required
        />

        {isSignup && (
          <AuthField
            label="Confirm password"
            name="confirmPassword"
            type="password"
            icon={LockKeyhole}
            placeholder="Repeat your password"
            autoComplete="new-password"
            value={form.confirmPassword}
            onChange={updateField}
            error={errors.confirmPassword}
            disabled={isBusy}
            required
          />
        )}

        {!isSignup && (
          <div className="auth-form-options">
            <Link
              to="/forgot-password"
              className="auth-text-button"
            >
              Forgot password?
            </Link>
          </div>
        )}

        {notice && (
          <div
            className={`auth-notice auth-notice-${notice.type}`}
            role={
              notice.type === "error"
                ? "alert"
                : "status"
            }
          >
            {notice.type === "error" ? (
              <AlertCircle size={18} />
            ) : notice.type === "success" ? (
              <CheckCircle2 size={18} />
            ) : (
              <Info size={18} />
            )}

            <span>{notice.message}</span>
          </div>
        )}
        {isSignup && notice?.type === "success" && (
          <Link
            to="/verify-email"
            className="auth-back-link"
          >
            Didn't receive the email? Resend verification
          </Link>
        )}
        {!isSignup && notice?.code === "email_not_confirmed" && (
  <Link
    to="/verify-email"
    className="auth-back-link"
  >
    Resend verification email
  </Link>
)}

        <AuthButton
          loading={isLoading}
          disabled={isGoogleLoading}
        >
          {isSignup ? "Create account" : "Sign in"}
        </AuthButton>
      </form>

      <p className="auth-switch">
        {isSignup
          ? "Already have an account?"
          : "New to Whip?"}

        <Link to={isSignup ? "/login" : "/signup"}>
          {isSignup ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </div>
  );
}

export default AuthForm;
