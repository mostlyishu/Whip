
const AI_CONFIG = require("../config/ai");

const {
  isValidConversationId,
} = require("./validateConversation");

function validateGeneration(body) {
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body)
  ) {
    return "Invalid request body.";
  }

  const allowedFields = ["requestId", "message"];

  for (const field of Object.keys(body)) {
    if (!allowedFields.includes(field)) {
      return `Unsupported field: ${field}`;
    }
  }

  if (!isValidConversationId(body.requestId)) {
    return "Invalid request ID.";
  }

  if (
    typeof body.message !== "string" ||
    !body.message.trim()
  ) {
    return "Message is required.";
  }

  if (
    body.message.length >
    AI_CONFIG.maxMessageLength
  ) {
    return "Message exceeds the maximum length.";
  }

  return null;
}

module.exports = validateGeneration;
