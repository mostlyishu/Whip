import { useState } from "react";
import { Link } from "react-router-dom";

import {
  Mail,
  LockKeyhole,
  UserRound,
  Info,
} from "lucide-react";

import AuthField from "./AuthField";
import AuthButton from "./AuthButton";
import AuthDivider from "./AuthDivider";
import GoogleButton from "./GoogleButton";

function AuthForm({ mode = "login" }) {
  const isSignup = mode === "signup";

  const [form, setForm] = useState({
    displayName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState("");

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

    setNotice("");
  }

  function validateForm() {
    const nextErrors = {};

    if (isSignup) {
      if (!form.displayName.trim()) {
        nextErrors.displayName =
          "Please enter your name.";
      } else if (
        form.displayName.trim().length > 100
      ) {
        nextErrors.displayName =
          "Name must not exceed 100 characters.";
      }
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        form.email.trim()
      )
    ) {
      nextErrors.email =
        "Enter a valid email address.";
    }

    if (!form.password) {
      nextErrors.password =
        "Please enter your password.";
    } else if (
      isSignup &&
      form.password.length < 8
    ) {
      nextErrors.password =
        "Use at least 8 characters.";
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

  function handleSubmit(event) {
    event.preventDefault();

    setNotice("");

    if (!validateForm()) return;

    setNotice(
      "Form validation passed. Account authentication will be connected in the next step."
    );
  }

  return (
    <div className="auth-card">
      <header className="auth-card-header">
        <span className="auth-card-eyebrow">
          {isSignup
            ? "GET STARTED"
            : "YOUR WORKSPACE"}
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

      <GoogleButton disabled />

      <AuthDivider />

      <form
        className="auth-form"
        onSubmit={handleSubmit}
        noValidate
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
            required
          />
        )}

        {!isSignup && (
          <div className="auth-form-options">
            <button
              type="button"
              className="auth-text-button"
              disabled
              title="Password recovery coming soon"
            >
              Forgot password?
            </button>
          </div>
        )}

        {notice && (
          <div
            className="auth-notice"
            role="status"
          >
            <Info size={18} />
            <span>{notice}</span>
          </div>
        )}

        <AuthButton>
          {isSignup
            ? "Create account"
            : "Sign in"}
        </AuthButton>
      </form>

      <p className="auth-switch">
        {isSignup
          ? "Already have an account?"
          : "New to Whip?"}

        <Link
          to={isSignup ? "/login" : "/signup"}
        >
          {isSignup
            ? "Sign in"
            : "Create an account"}
        </Link>
      </p>
    </div>
  );
}

export default AuthForm;