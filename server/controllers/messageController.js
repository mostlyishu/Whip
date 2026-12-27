
const createUserClient = require(
  "../lib/createUserClient"
);

const conversationRepository = require(
  "../repositories/conversationRepository"
);

const messageRepository = require(
  "../repositories/messageRepository"
);

const {
  isValidConversationId,
} = require("../utils/validateConversation");

async function listMessages(req, res) {
  const { id } = req.params;

  if (!isValidConversationId(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid conversation ID.",
    });
  }

  const {
    limit = "100",
    offset = "0",
  } = req.query;

  if (
    typeof limit !== "string" ||
    !/^\d+$/.test(limit) ||
    typeof offset !== "string" ||
    !/^\d+$/.test(offset)
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid pagination.",
    });
  }

  const pageLimit = Number(limit);
  const pageOffset = Number(offset);

  if (
    !Number.isSafeInteger(pageLimit) ||
    pageLimit < 1 ||
    pageLimit > 200 ||
    !Number.isSafeInteger(pageOffset) ||
    pageOffset < 0 ||
    pageOffset > 100000
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid pagination.",
    });
  }

  try {
    const db = createUserClient(req.accessToken);

    const conversation =
      await conversationRepository.getConversation(
        db,
        req.user.id,
        id
      );

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    const messages =
      await messageRepository.listMessages(
        db,
        id,
        {
          limit: pageLimit,
          offset: pageOffset,
        }
      );

    return res.json({
      success: true,
      messages,
      pagination: {
        limit: pageLimit,
        offset: pageOffset,
      },
    });
  } catch (error) {
    console.error(
      "Message retrieval failed:",
      error.code || error.name || "UNKNOWN_ERROR"
    );

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve messages.",
    });
  }
}
async function getGenerationStatus(req, res) {
  const { id, requestId } = req.params;

  res.setHeader("Cache-Control", "no-store");

  if (!isValidConversationId(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid conversation ID.",
    });
  }

  if (!isValidConversationId(requestId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid request ID.",
    });
  }

  try {
    const db = createUserClient(req.accessToken);

    const conversation =
      await conversationRepository.getConversation(
        db,
        req.user.id,
        id
      );

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    const status =
      await messageRepository.getGenerationStatus(
        db,
        id,
        requestId
      );

    return res.json({
      success: true,
      requestId,
      status,
    });
  } catch (error) {
    console.error(
      "Generation status retrieval failed:",
      error.code || error.name
    );

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve generation status.",
    });
  }
}

module.exports = {
  listMessages,
  getGenerationStatus,
};
