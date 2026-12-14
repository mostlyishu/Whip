
export function toClientMessage(message) {
  return {
    id: message.id,
    role: message.role,
    content: message.content,
    requestId: message.request_id,
    conversationId: message.conversation_id,
    position: message.position,
    model: message.model,
    status: message.status,
    createdAt: message.created_at,
    updatedAt: message.updated_at,

    isStreaming: message.status === "streaming",
    isStopped: message.status === "stopped",
    isFailed: message.status === "failed",
  };
}

export function toClientMessages(messages) {
  return [...messages]
    .sort((a, b) => a.position - b.position)
    .map(toClientMessage);
}
