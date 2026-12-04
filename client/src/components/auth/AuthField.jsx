import { useState, useId } from "react";
import { Eye, EyeOff } from "lucide-react";

function AuthField({
  label,
  type = "text",
  icon: Icon,
  error,
  ...inputProps
}) {
  const id = useId();

  const [passwordVisible, setPasswordVisible] =
    useState(false);

  const isPassword = type === "password";

  const inputType =
    isPassword && passwordVisible
      ? "text"
      : type;

  return (
    <div className="auth-field">
      <label htmlFor={id}>
        {label}
      </label>

      <div
        className={`auth-input-wrapper ${
          error ? "auth-input-error" : ""
        }`}
      >
        {Icon && (
          <Icon
            size={18}
            className="auth-input-icon"
            aria-hidden="true"
          />
        )}

        <input
          {...inputProps}
          id={id}
          type={inputType}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? `${id}-error` : undefined
          }
        />

        {isPassword && (
          <button
            type="button"
            className="auth-password-toggle"
            disabled={inputProps.disabled}
            onClick={() =>
              setPasswordVisible(
                (current) => !current
              )
            }
            aria-label={
              passwordVisible
                ? "Hide password"
                : "Show password"
            }
          >
            {passwordVisible ? (
              <EyeOff size={18} />
            ) : (
              <Eye size={18} />
            )}
          </button>
        )}
      </div>

      {error && (
        <span
          id={`${id}-error`}
          className="auth-field-error"
        >
          {error}
        </span>
      )}
    </div>
  );
}

export default AuthField;