function validateConversationSearch(body) {
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body)
  ) {
    return {
      error: "Invalid request body.",
    };
  }

  const allowedFields = [
    "query",
    "limit",
    "offset",
  ];

  for (const field of Object.keys(body)) {
    if (!allowedFields.includes(field)) {
      return {
        error: `Unsupported field: ${field}`,
      };
    }
  }

  const {
    query,
    limit = 25,
    offset = 0,
  } = body;

  if (typeof query !== "string") {
    return {
      error: "Search query must be a string.",
    };
  }

  const normalizedQuery = query.trim();

  if (
    normalizedQuery.length < 2 ||
    normalizedQuery.length > 200
  ) {
    return {
      error:
        "Search query must contain 2 to 200 characters.",
    };
  }

  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 50
  ) {
    return {
      error: "Invalid search limit.",
    };
  }

  if (
    !Number.isInteger(offset) ||
    offset < 0 ||
    offset > 100000
  ) {
    return {
      error: "Invalid search offset.",
    };
  }

  return {
    query: normalizedQuery,
    limit,
    offset,
  };
}

module.exports = validateConversationSearch;