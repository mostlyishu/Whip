
import { supabase } from "../lib/supabase";
import { ApiError } from "../utils/apiErrors";

const API_URL =
  import.meta.env.VITE_API_URL ||
  "http://localhost:5001";

async function getAuthHeaders() {
  const { data, error } =
    await supabase.auth.getSession();

  if (
    error &&
    (
      error.name === "AuthRetryableFetchError" ||
      error.status >= 500 ||
      error.status === 429
    )
  ) {
    throw new ApiError(
      "Authentication service unavailable.",
      503,
      "AUTH_UNAVAILABLE"
    );
  }

  if (error || !data.session?.access_token) {
    throw new ApiError(
      "Authentication required.",
      401,
      "AUTH_REQUIRED"
    );
  }

  return {
    "Content-Type": "application/json",
    Authorization:
      `Bearer ${data.session.access_token}`,
  };
}

async function handleResponseError(response) {
  const errors = {
    400: "INVALID_REQUEST",
    401: "SESSION_EXPIRED",
    403: "FORBIDDEN",
    429: "RATE_LIMITED",
    503: "AUTH_UNAVAILABLE",
  };

  throw new ApiError(
    `Request failed: ${response.status}`,
    response.status,
    errors[response.status] || "SERVER_ERROR"
  );
}
async function apiFetch(url, options = {}) {
  try {
    return await fetch(url, options);
  } catch (error) {
    if (
      error.name === "AbortError" ||
      options.signal?.aborted
    ) {
      throw error;
    }

    throw new ApiError(
      "Unable to reach the server.",
      0,
      "NETWORK_ERROR"
    );
  }
}

export async function checkServer() {
  const response = await apiFetch(
    `${API_URL}/api/health`
  );

  if (!response.ok) {
    throw new Error("Server request failed.");
  }

  return response.json();
}

export async function getCurrentUser() {
  const headers = await getAuthHeaders();

  const response = await apiFetch(
    `${API_URL}/api/auth/me`,
    { headers }
  );

  if (!response.ok) {
    await handleResponseError(response);
  }

  return response.json();
}

export async function sendChatMessage(message) {
  const headers = await getAuthHeaders();

  const response =await apiFetch(
    `${API_URL}/api/chat`,
    {
      method: "POST",
      headers,
      body: JSON.stringify({ message }),
    }
  );

  if (!response.ok) {
    await handleResponseError(response);
  }

  return response.json();
}

export async function streamChatMessage(
  messages,
  { onDelta, signal } = {}
) {
  const headers = await getAuthHeaders();

  const response = await apiFetch(
    `${API_URL}/api/chat/stream`,
    {
      method: "POST",
      headers,
      body: JSON.stringify({ messages }),
      signal,
    }
  );

  if (!response.ok) {
    await handleResponseError(response);
  }

  if (!response.body) {
    throw new Error(
      "Streaming is not supported."
    );
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  let buffer = "";
  let completed = false;

  function processLine(line) {
    if (!line.trim()) return;

    const event = JSON.parse(line);

    switch (event.type) {
      case "delta":
        if (typeof event.content === "string") {
          onDelta?.(event.content);
        }
        break;

      case "done":
        completed = true;
        break;

      case "error":
        throw new Error(
          event.message || "Streaming failed."
        );

      default:
        break;
    }
  }

  try {
    while (!completed) {
      const { done, value } = await reader.read();

      if (done) {
        buffer += decoder.decode();

        if (buffer.trim()) {
          processLine(buffer);
        }

        break;
      }

      buffer += decoder.decode(value, {
        stream: true,
      });

      const lines = buffer.split("\n");

      buffer = lines.pop() || "";

      for (const line of lines) {
        processLine(line);

        if (completed) break;
      }
    }

    if (!completed) {
      throw new Error(
        "The response stream ended unexpectedly."
      );
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
