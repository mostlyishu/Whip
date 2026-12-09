
import { supabase } from "../lib/supabase";

const API_URL =
  import.meta.env.VITE_API_URL ||
  "http://localhost:5001";

async function getAuthHeaders() {
  const { data, error } =
    await supabase.auth.getSession();

  if (error || !data.session?.access_token) {
    throw new Error(
      "Please sign in to continue."
    );
  }

  return {
    "Content-Type": "application/json",
    Authorization:
      `Bearer ${data.session.access_token}`,
  };
}

async function handleResponseError(response) {
  if (response.status === 401) {
    throw new Error(
      "Your session is invalid or expired. Please sign in again."
    );
  }

  if (response.status === 503) {
    throw new Error(
      "The authentication service is temporarily unavailable."
    );
  }

  throw new Error(
    `Request failed: ${response.status}`
  );
}

export async function checkServer() {
  const response = await fetch(
    `${API_URL}/api/health`
  );

  if (!response.ok) {
    throw new Error("Server request failed.");
  }

  return response.json();
}

export async function getCurrentUser() {
  const headers = await getAuthHeaders();

  const response = await fetch(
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

  const response = await fetch(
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

  const response = await fetch(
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
