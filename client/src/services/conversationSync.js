
import { getConversationMessages } from "./api";
import { toClientMessages } from "../utils/messageAdapter";

const PAGE_SIZE = 200;

export async function fetchStoredMessages(
  conversationId,
  { signal } = {}
) {
  const messages = [];
  let offset = 0;

  while (true) {
    const result = await getConversationMessages(
      conversationId,
      {
        limit: PAGE_SIZE,
        offset,
        signal,
      }
    );

    if (!Array.isArray(result.messages)) {
      throw new Error("Invalid message response.");
    }

    messages.push(...result.messages);

    if (result.messages.length < PAGE_SIZE) {
      break;
    }

    offset += PAGE_SIZE;

    if (offset > 100000) {
      throw new Error(
        "Conversation exceeds retrieval limit."
      );
    }
  }

  return toClientMessages(messages);
}
