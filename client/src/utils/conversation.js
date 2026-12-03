export function buildConversation(messages) {
  return messages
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
}