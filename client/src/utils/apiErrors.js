
export class ApiError extends Error {
  constructor(message, status = 0, code = "UNKNOWN_ERROR") {
    super(message);

    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export function getApiErrorMessage(error) {
  if (error instanceof ApiError) {
    switch (error.code) {
      case "AUTH_REQUIRED":
      case "SESSION_EXPIRED":
        return "Your session has expired. Sign out and sign in again to continue.";

      case "AUTH_UNAVAILABLE":
        return "Authentication is temporarily unavailable. Please try again shortly.";

      case "RATE_LIMITED":
        return "Too many requests. Please wait a moment and try again.";

      case "INVALID_REQUEST":
        return "Your request could not be processed. Try a shorter message.";

      case "FORBIDDEN":
        return "You don't have permission to perform this action.";

      case "NETWORK_ERROR":
        return "Unable to connect to Whip. Check your connection and try again.";

      default:
        break;
    }
  }

  return "Whip couldn't complete the response. Please try again.";
}
