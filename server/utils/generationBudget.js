
function appendWithinBudget(
  currentContent,
  incomingContent,
  maxCharacters
) {
  const remaining = Math.max(
    0,
    maxCharacters - currentContent.length
  );

  let acceptedContent =
    incomingContent.slice(0, remaining);

  // Avoid splitting a Unicode surrogate pair.
  if (/[\uD800-\uDBFF]$/.test(acceptedContent)) {
    acceptedContent =
      acceptedContent.slice(0, -1);
  }

  const content =
    currentContent + acceptedContent;

  return {
    content,

    acceptedContent,

    limitReached:
      content.length >= maxCharacters ||
      acceptedContent.length <
        incomingContent.length,
  };
}

module.exports = appendWithinBudget;
