import { AI_CONFIG } from "../config/ai.js";

export function buildConversation(messages) {
  const validMessages = messages
    .filter((message) => {
      return (
        (message.role === "user" ||
          message.role === "assistant") &&
        message.type !== "error" &&
        !message.isStreaming &&
        !message.isStopped &&
        !message.isFailed &&
        typeof message.content === "string" &&
        message.content.trim().length > 0
      );
    })
    .map((message) => ({
      role: message.role,
      content: message.content,
    }));

  const selectedMessages = [];

  let totalCharacters = 0;

  for (
    let i = validMessages.length - 1;
    i >= 0;
    i--
  ) {
    const message = validMessages[i];

    if (
      selectedMessages.length >=
      AI_CONFIG.maxHistoryMessages
    ) {
      break;
    }

    if (
      message.content.length >
      AI_CONFIG.maxMessageLength
    ) {
      break;
    }

    if (
      totalCharacters + message.content.length >
      AI_CONFIG.maxContextCharacters
    ) {
      break;
    }

    selectedMessages.push(message);

    totalCharacters += message.content.length;
  }

  selectedMessages.reverse();

  // Avoid starting context with an orphaned AI reply.
  while (
    selectedMessages[0]?.role === "assistant"
  ) {
    selectedMessages.shift();
  }

  return selectedMessages;
}