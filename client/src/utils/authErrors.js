const AUTH_ERRORS = {
  invalid_credentials:
    "Incorrect email or password.",

  email_not_confirmed:
    "Please verify your email before signing in.",

  user_already_exists:
    "Unable to create an account with these details. Try signing in instead.",

  weak_password:
    "Please choose a stronger password.",

  over_email_send_rate_limit:
    "Too many email requests. Please try again later.",

  over_request_rate_limit:
    "Too many attempts. Please wait and try again.",

  signup_disabled:
    "Account registration is currently unavailable.",

  email_address_invalid:
    "Please enter a valid email address.",
    same_password:
  "Choose a password different from your current password.",

otp_expired:
  "This link has expired. Please request a new one.",

session_not_found:
  "Your session has expired. Please sign in again.",

validation_failed:
  "Please check your details and try again.",

reauthentication_needed:
  "Please authenticate again before changing your password.",
};

export function getAuthErrorMessage(error) {
  return (
    AUTH_ERRORS[error?.code] ||
    "Something went wrong. Please try again."
  );
}