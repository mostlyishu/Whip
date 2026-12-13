
const AI_CONFIG = require("../config/ai");

function buildStoredContext(messages) {
  const context = [];
  let totalCharacters = 0;

  for (const message of messages) {
    if (
      message.status !== "completed" ||
      !["user", "assistant"].includes(message.role) ||
      typeof message.content !== "string" ||
      !message.content.trim()
    ) {
      continue;
    }

    if (
      context.length >= AI_CONFIG.maxHistoryMessages ||
      message.content.length >
        AI_CONFIG.maxMessageLength ||
      totalCharacters + message.content.length >
        AI_CONFIG.maxContextCharacters
    ) {
      break;
    }

    context.push({
      role: message.role,
      content: message.content,
    });

    totalCharacters += message.content.length;
  }

  context.reverse();

  while (
    context.length > 0 &&
    context[0].role === "assistant"
  ) {
    context.shift();
  }

  return context;
}

module.exports = buildStoredContext;
