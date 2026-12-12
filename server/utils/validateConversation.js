
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidConversationId(id) {
  return (
    typeof id === "string" &&
    UUID_PATTERN.test(id)
  );
}

function isObject(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
  );
}

function validateTitle(title) {
  return (
    typeof title === "string" &&
    title.trim().length > 0 &&
    title.trim().length <= 200
  );
}

function validateCreateConversation(body) {
  if (!isObject(body)) {
    return "Invalid request body.";
  }

  const allowedFields = ["title"];

  for (const field of Object.keys(body)) {
    if (!allowedFields.includes(field)) {
      return `Unsupported field: ${field}`;
    }
  }

  if (
    body.title !== undefined &&
    !validateTitle(body.title)
  ) {
    return "Title must contain 1 to 200 characters.";
  }

  return null;
}

function validateUpdateConversation(body) {
  if (!isObject(body)) {
    return "Invalid request body.";
  }

  const fields = Object.keys(body);

  if (fields.length === 0) {
    return "At least one field is required.";
  }

  const allowedFields = [
    "title",
    "is_pinned",
    "is_archived",
  ];

  for (const field of fields) {
    if (!allowedFields.includes(field)) {
      return `Unsupported field: ${field}`;
    }
  }

  if (
    fields.includes("title") &&
    !validateTitle(body.title)
  ) {
    return "Title must contain 1 to 200 characters.";
  }

  for (const field of [
    "is_pinned",
    "is_archived",
  ]) {
    if (
      fields.includes(field) &&
      typeof body[field] !== "boolean"
    ) {
      return `${field} must be a boolean.`;
    }
  }

  return null;
}

module.exports = {
  isValidConversationId,
  validateCreateConversation,
  validateUpdateConversation,
};
