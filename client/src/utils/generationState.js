
const TERMINAL_STATUSES = [
  "completed",
  "stopped",
  "failed",
];

export function getGenerationState(
  messages,
  requestId
) {
  const assistant = messages.find(
    (message) =>
      message.requestId === requestId &&
      message.role === "assistant"
  );

  if (!assistant) {
    return {
      status: "missing",
      isTerminal: false,
      assistant: null,
    };
  }

  return {
    status: assistant.status,
    isTerminal: TERMINAL_STATUSES.includes(
      assistant.status
    ),
    assistant,
  };
}
