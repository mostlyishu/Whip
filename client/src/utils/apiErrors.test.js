
import test from "node:test";
import assert from "node:assert/strict";

import {
  ApiError,
  getApiErrorMessage,
} from "./apiErrors.js";

test("creates a typed API error", () => {
  const error = new ApiError(
    "Session expired",
    401,
    "SESSION_EXPIRED"
  );

  assert.ok(error instanceof Error);
  assert.equal(error.name, "ApiError");
  assert.equal(error.status, 401);
  assert.equal(error.code, "SESSION_EXPIRED");
  assert.equal(error.message, "Session expired");
});

test("provides session expiration guidance", () => {
  const error = new ApiError(
    "Unauthorized",
    401,
    "SESSION_EXPIRED"
  );

  assert.match(
    getApiErrorMessage(error),
    /sign in again/i
  );
});

test("handles missing authentication", () => {
  const error = new ApiError(
    "Authentication required",
    401,
    "AUTH_REQUIRED"
  );

  assert.match(
    getApiErrorMessage(error),
    /sign in again/i
  );
});

test("handles authentication service failures", () => {
  const error = new ApiError(
    "Unavailable",
    503,
    "AUTH_UNAVAILABLE"
  );

  assert.match(
    getApiErrorMessage(error),
    /temporarily unavailable/i
  );
});

test("handles network errors", () => {
  const error = new ApiError(
    "Network failure",
    0,
    "NETWORK_ERROR"
  );

  assert.match(
    getApiErrorMessage(error),
    /check your connection/i
  );
});

test("handles rate limiting", () => {
  const error = new ApiError(
    "Rate limited",
    429,
    "RATE_LIMITED"
  );

  assert.match(
    getApiErrorMessage(error),
    /too many requests/i
  );
});

test("does not expose internal error messages", () => {
  const error = new Error(
    "Internal implementation details"
  );

  assert.equal(
    getApiErrorMessage(error),
    "Whip couldn't complete the response. Please try again."
  );
});
