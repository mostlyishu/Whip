import { ApiError } from "./apiErrors.js";

function streamError(message) {
  return new ApiError(
    message,
    0,
    "STREAM_ERROR"
  );
}

export async function readPersistentStream(
  body,
  {
    conversationId,
    requestId,
    onStart,
    onDelta,
    onDone,
  } = {}
) {
  if (!body) {
    throw streamError(
      "Streaming is not supported."
    );
  }

  const reader = body.getReader();
  const decoder = new TextDecoder();

  let buffer = "";
  let started = false;
  let assistantMessageId = null;

  function processLine(line) {
    if (!line.trim()) return null;

    let event;

    try {
      event = JSON.parse(line);
    } catch {
      throw streamError(
        "Invalid streaming JSON."
      );
    }

    if (
      !event ||
      typeof event !== "object" ||
      Array.isArray(event)
    ) {
      throw streamError(
        "Invalid stream event."
      );
    }

    switch (event.type) {
      case "start": {
        if (
          started ||
          event.conversationId !== conversationId ||
          event.requestId !== requestId ||
          typeof event.userMessageId !== "string" ||
          !event.userMessageId ||
          typeof event.assistantMessageId !== "string" ||
          !event.assistantMessageId
        ) {
          throw streamError(
            "Invalid stream initialization."
          );
        }

        started = true;

        assistantMessageId =
          event.assistantMessageId;

        onStart?.(event);

        return null;
      }

      case "delta": {
        if (
          !started ||
          typeof event.content !== "string"
        ) {
          throw streamError(
            "Invalid streaming delta."
          );
        }

        onDelta?.(event.content);

        return null;
      }

      case "done": {
        if (
          !started ||
          event.assistantMessageId !==
            assistantMessageId ||
          !["completed", "stopped"].includes(
            event.status
          )
        ) {
          throw streamError(
            "Invalid completion event."
          );
        }

        onDone?.(event);

        return event;
      }

      case "error": {
        throw streamError(
          typeof event.message === "string"
            ? event.message
            : "Streaming failed."
        );
      }

      default: {
        throw streamError(
          "Unknown streaming event."
        );
      }
    }
  }

  try {
    while (true) {
      const { done, value } =
        await reader.read();

      if (done) {
        buffer += decoder.decode();

        if (buffer.trim()) {
          const result = processLine(buffer);

          if (result) return result;
        }

        break;
      }

      buffer += decoder.decode(value, {
        stream: true,
      });

      const lines = buffer.split("\n");

      buffer = lines.pop() || "";

      for (const line of lines) {
        const result = processLine(line);

        if (result) return result;
      }
    }

    throw new ApiError(
      "The response stream ended unexpectedly.",
      0,
      "STREAM_INTERRUPTED"
    );
  } finally {
    await reader.cancel().catch(() => {});

    reader.releaseLock();
  }
}