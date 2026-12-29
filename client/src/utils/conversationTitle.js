export const MAX_TITLE_LENGTH = 60;

export function createConversationTitle(message) {
  if (typeof message !== "string") {
    return "New chat";
  }

  const normalized = message
    .replace(/\s+/g, " ")
    .trim();

  if (!normalized) {
    return "New chat";
  }

  const characters = Array.from(normalized);

  if (characters.length <= MAX_TITLE_LENGTH) {
    return normalized;
  }

  const visible = characters.slice(
    0,
    MAX_TITLE_LENGTH - 1
  );

  const wordBoundary =
    visible.lastIndexOf(" ");

  const minimumLength =
    Math.floor(MAX_TITLE_LENGTH / 2);

  const shortened =
    wordBoundary >= minimumLength
      ? visible.slice(0, wordBoundary)
      : visible;

  return shortened.join("").trimEnd() + "…";
}