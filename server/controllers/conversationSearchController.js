const createUserClient = require(
  "../lib/createUserClient"
);

const validateConversationSearch = require(
  "../utils/validateConversationSearch"
);

const {
  searchConversations,
} = require(
  "../repositories/conversationSearchRepository"
);

async function searchConversationController(
  req,
  res
) {
  res.setHeader(
    "Cache-Control",
    "no-store"
  );

  const validation =
    validateConversationSearch(req.body);

  if (validation.error) {
    return res.status(400).json({
      success: false,
      message: validation.error,
    });
  }

  const {
    query,
    limit,
    offset,
  } = validation;

  try {
    const db = createUserClient(
      req.accessToken
    );

    const {
      results,
      hasMore,
    } = await searchConversations(
      db,
      {
        query,
        limit,
        offset,
      }
    );

    return res.json({
      success: true,
      results,
      pagination: {
        limit,
        offset,
        hasMore,
      },
    });
  } catch (error) {
    console.error(
      "Conversation search failed:",
      error.code || error.name
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to search conversations.",
    });
  }
}

module.exports = searchConversationController;