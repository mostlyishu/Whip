export function getConversationTitle(conversation) {
  return conversation.title?.trim() || "Untitled chat";
}

function createSearchPattern(query, flags = "iu") {
  const normalized = query.trim();

  if (!normalized) return null;

  const escaped = normalized.replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&"
  );

  return new RegExp(`(${escaped})`, flags);
}

export function searchConversations(
  conversations,
  query
) {
  const pattern = createSearchPattern(query);

  if (!pattern) return [...conversations];

  return conversations.filter((conversation) =>
    pattern.test(getConversationTitle(conversation))
  );
}

export function highlightTitle(title, query) {
  const pattern = createSearchPattern(query, "giu");

  if (!pattern) {
    return [{ text: title, match: false }];
  }

  return title
    .split(pattern)
    .map((text, index) => ({
      text,
      match: index % 2 === 1,
    }))
    .filter((part) => part.text !== "");
}