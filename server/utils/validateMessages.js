const AI_CONFIG = require("../config/ai");

function validateMessages(messages) {
  if (!Array.isArray(messages)) {
    return "Messages must be an array";
  }

  if (messages.length === 0) {
    return "At least one message is required";
  }

  if (
    messages.length > AI_CONFIG.maxHistoryMessages
  ) {
    return "Too many messages in conversation";
  }

  let totalCharacters = 0;

  for (const message of messages) {
    if (
      !message ||
      typeof message !== "object" ||
      Array.isArray(message)
    ) {
      return "Invalid message format";
    }

    if (
      message.role !== "user" &&
      message.role !== "assistant"
    ) {
      return "Invalid message role";
    }

    if (
      typeof message.content !== "string" ||
      !message.content.trim()
    ) {
      return "Message content is required";
    }

    if (
      message.content.length >
      AI_CONFIG.maxMessageLength
    ) {
      return "Message is too long";
    }

    totalCharacters += message.content.length;
  }

  if (
    totalCharacters >
    AI_CONFIG.maxContextCharacters
  ) {
    return "Conversation context is too large";
  }

  if (
    messages[messages.length - 1].role !== "user"
  ) {
    return "The last message must be from the user";
  }

  return null;
}

module.exports = validateMessages;