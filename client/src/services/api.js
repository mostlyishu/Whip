const API_URL = "http://localhost:5001";

export async function checkServer() {
  const response = await fetch(`${API_URL}/api/health`);

  if (!response.ok) {
    throw new Error("Server request failed");
  }

  return response.json();
}

export async function sendChatMessage(message) {
  const response = await fetch(`${API_URL}/api/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message,
    }),
  });

  if (!response.ok) {
    throw new Error(`AI request failed: ${response.status}`);
  }

  return response.json();
}
export async function streamChatMessage(
  messages,
  { onDelta, signal } = {}
) {
  const response = await fetch(
    `${API_URL}/api/chat/stream`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ messages }),
      signal,
    }
  );

  if (!response.ok) {
    throw new Error(
      `Streaming request failed: ${response.status}`
    );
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
      const { done, value } =
        await reader.read();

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