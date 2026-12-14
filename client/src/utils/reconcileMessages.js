
export function reconcileMessages(
  localMessages,
  storedMessages
) {
  const localById = new Map(
    localMessages.map((message) => [
      message.id,
      message,
    ])
  );

  const localByRequest = new Map(
    localMessages
      .filter((message) => message.requestId)
      .map((message) => [
        `${message.requestId}:${message.role}`,
        message,
      ])
  );

  return storedMessages.map((stored) => {
    const local =
      localById.get(stored.id) ||
      localByRequest.get(
        `${stored.requestId}:${stored.role}`
      );

    if (
      stored.status === "streaming" &&
      local?.content
    ) {
      return {
        ...stored,
        content: local.content,
        isStreaming: false,
      };
    }

    return {
      ...stored,
      isStreaming: false,
    };
  });
}
