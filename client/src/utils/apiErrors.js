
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

      case "NOT_FOUND":
  return "This conversation is no longer available.";

case "DUPLICATE_REQUEST":
  return "This message has already been submitted.";

case "GENERATION_IN_PROGRESS":
  return "A response is already being generated.";

case "REQUEST_ID_CONFLICT":
  return "This message request conflicts with an existing request.";

case "CONFLICT":
  return "This conversation has an active or conflicting request. Please try again shortly.";

case "STREAM_ERROR":
  return "Whip couldn't complete the response.";

case "STREAM_INTERRUPTED":
  return "The response was interrupted. Your conversation may still have been saved.";  

      default:
        break;
    }
  }

  return "Whip couldn't complete the response. Please try again.";
}
