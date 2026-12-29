export const MAX_CONVERSATION_TITLE_LENGTH = 200;

export function validateConversationTitle(title) {
  if (
    typeof title !== "string" ||
    !title.trim()
  ) {
    return "Please enter a conversation title.";
  }

  if (
    title.trim().length >
    MAX_CONVERSATION_TITLE_LENGTH
  ) {
    return "Title must not exceed 200 characters.";
  }

  return null;
}