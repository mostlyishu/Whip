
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
    404: "NOT_FOUND",
    409: "CONFLICT",
    429: "RATE_LIMITED",
    503: "AUTH_UNAVAILABLE",
  };

  const payload = await response
    .json()
    .catch(() => null);

  const knownCodes = [
    "DUPLICATE_REQUEST",
    "GENERATION_IN_PROGRESS",
    "REQUEST_ID_CONFLICT",
  ];

  const code = knownCodes.includes(payload?.code)
    ? payload.code
    : errors[response.status] || "SERVER_ERROR";

  throw new ApiError(
    `Request failed: ${response.status}`,
    response.status,
    code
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

export async function createConversation(
  { title = "New chat", signal } = {}
) {
  const headers = await getAuthHeaders();

  const response = await apiFetch(
    `${API_URL}/api/conversations`,
    {
      method: "POST",
      headers,
      body: JSON.stringify({ title }),
      signal,
    }
  );

  if (!response.ok) {
    await handleResponseError(response);
  }

  const data = await response.json();

  return data.conversation;
}

export async function getConversations({
  archived = false,
  limit = 50,
  offset = 0,
  signal,
} = {}) {
  const headers = await getAuthHeaders();

  const params = new URLSearchParams({
    archived: String(archived),
    limit: String(limit),
    offset: String(offset),
  });

  const response = await apiFetch(
    `${API_URL}/api/conversations?${params}`,
    {
      headers,
      signal,
    }
  );

  if (!response.ok) {
    await handleResponseError(response);
  }

  return response.json();
}

export async function getConversation(
  conversationId,
  { signal } = {}
) {
  const headers = await getAuthHeaders();

  const response = await apiFetch(
    `${API_URL}/api/conversations/${encodeURIComponent(conversationId)}`,
    {
      headers,
      signal,
    }
  );

  if (!response.ok) {
    await handleResponseError(response);
  }

  const data = await response.json();

  return data.conversation;
}

export async function getConversationMessages(
  conversationId,
  {
    limit = 100,
    offset = 0,
    signal,
  } = {}
) {
  const headers = await getAuthHeaders();

  const params = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
  });

  const response = await apiFetch(
    `${API_URL}/api/conversations/${encodeURIComponent(conversationId)}/messages?${params}`,
    {
      headers,
      signal,
    }
  );

  if (!response.ok) {
    await handleResponseError(response);
  }

  return response.json();
}

export async function streamPersistentMessage(
  conversationId,
  { requestId, message },
  {
    onStart,
    onDelta,
    onDone,
    signal,
  } = {}
) {
  const headers = await getAuthHeaders();

  const response = await apiFetch(
    `${API_URL}/api/conversations/${encodeURIComponent(conversationId)}/stream`,
    {
      method: "POST",
      headers,
      body: JSON.stringify({
        requestId,
        message,
      }),
      signal,
    }
  );

  if (!response.ok) {
    await handleResponseError(response);
  }

  if (!response.body) {
    throw new ApiError(
      "Streaming is not supported.",
      0,
      "STREAM_ERROR"
    );
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  let buffer = "";
  let started = false;
  let completed = false;
  let finalEvent = null;

  function processLine(line) {
    if (!line.trim()) return;

    const event = JSON.parse(line);

    switch (event.type) {
      case "start":
        if (
          started ||
          event.conversationId !== conversationId ||
          event.requestId !== requestId ||
          !event.userMessageId ||
          !event.assistantMessageId
        ) {
          throw new ApiError(
            "Invalid stream initialization.",
            0,
            "STREAM_ERROR"
          );
        }

        started = true;
        onStart?.(event);
        break;

      case "delta":
        if (
          !started ||
          typeof event.content !== "string"
        ) {
          throw new ApiError(
            "Invalid streaming event.",
            0,
            "STREAM_ERROR"
          );
        }

        onDelta?.(event.content);
        break;

      case "done":
        if (
          !started ||
          !["completed", "stopped"].includes(
            event.status
          )
        ) {
          throw new ApiError(
            "Invalid completion event.",
            0,
            "STREAM_ERROR"
          );
        }

        finalEvent = event;
        completed = true;

        onDone?.(event);
        break;

      case "error":
        throw new ApiError(
          event.message || "Streaming failed.",
          0,
          "STREAM_ERROR"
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
      throw new ApiError(
        "The response stream ended unexpectedly.",
        0,
        "STREAM_INTERRUPTED"
      );
    }

    return finalEvent;
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
export async function getGenerationStatus(
  conversationId,
  requestId,
  { signal } = {}
) {
  const headers = await getAuthHeaders();

  const response = await apiFetch(
    `${API_URL}/api/conversations/${encodeURIComponent(conversationId)}/generations/${encodeURIComponent(requestId)}`,
    {
      headers,
      signal,
      cache: "no-store",
    }
  );

  if (!response.ok) {
    await handleResponseError(response);
  }

  const data = await response.json();

  const validStatuses = [
    "missing",
    "streaming",
    "completed",
    "stopped",
    "failed",
  ];

  if (
    data.success !== true ||
    data.requestId !== requestId ||
    !validStatuses.includes(data.status)
  ) {
    throw new ApiError(
      "Invalid generation status response.",
      0,
      "STREAM_ERROR"
    );
  }

  return data.status;
}

