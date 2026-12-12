
const createUserClient = require("../lib/createUserClient");

const repository = require(
  "../repositories/conversationRepository"
);

const AI_CONFIG = require("../config/ai");

const {
  isValidConversationId,
  validateCreateConversation,
  validateUpdateConversation,
} = require("../utils/validateConversation");

function badRequest(res, message) {
  return res.status(400).json({
    success: false,
    message,
  });
}

function notFound(res) {
  return res.status(404).json({
    success: false,
    message: "Conversation not found.",
  });
}

function handleError(res, error) {
  console.error(
    "Conversation operation failed:",
    error.code || error.name || "UNKNOWN_ERROR"
  );

  return res.status(500).json({
    success: false,
    message: "Unable to complete conversation operation.",
  });
}

async function createConversation(req, res) {
  const body = req.body ?? {};

  const validationError =
    validateCreateConversation(body);

  if (validationError) {
    return badRequest(res, validationError);
  }

  try {
    const db = createUserClient(req.accessToken);

    const conversation =
      await repository.createConversation(
        db,
        req.user.id,
        {
          title: body.title?.trim() || "New chat",
          model: AI_CONFIG.model,
        }
      );

    return res.status(201).json({
      success: true,
      conversation,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

async function listConversations(req, res) {
  const {
    archived = "false",
    limit = "50",
    offset = "0",
  } = req.query;

  if (!["true", "false"].includes(archived)) {
    return badRequest(res, "Invalid archived filter.");
  }

  if (
    typeof limit !== "string" ||
    !/^\d+$/.test(limit) ||
    typeof offset !== "string" ||
    !/^\d+$/.test(offset)
  ) {
    return badRequest(res, "Invalid pagination.");
  }

  const pageLimit = Number(limit);
  const pageOffset = Number(offset);

  if (
    !Number.isSafeInteger(pageLimit) ||
    pageLimit < 1 ||
    pageLimit > 100 ||
    !Number.isSafeInteger(pageOffset) ||
    pageOffset < 0 ||
    pageOffset > 100000
  ) {
    return badRequest(res, "Invalid pagination.");
  }

  try {
    const db = createUserClient(req.accessToken);

    const conversations =
      await repository.listConversations(
        db,
        req.user.id,
        {
          archived: archived === "true",
          limit: pageLimit,
          offset: pageOffset,
        }
      );

    return res.json({
      success: true,
      conversations,
      pagination: {
        limit: pageLimit,
        offset: pageOffset,
      },
    });
  } catch (error) {
    return handleError(res, error);
  }
}

async function getConversation(req, res) {
  const { id } = req.params;

  if (!isValidConversationId(id)) {
    return badRequest(res, "Invalid conversation ID.");
  }

  try {
    const db = createUserClient(req.accessToken);

    const conversation =
      await repository.getConversation(
        db,
        req.user.id,
        id
      );

    if (!conversation) {
      return notFound(res);
    }

    return res.json({
      success: true,
      conversation,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

async function updateConversation(req, res) {
  const { id } = req.params;

  if (!isValidConversationId(id)) {
    return badRequest(res, "Invalid conversation ID.");
  }

  const validationError =
    validateUpdateConversation(req.body);

  if (validationError) {
    return badRequest(res, validationError);
  }

  const updates = {};

  if (req.body.title !== undefined) {
    updates.title = req.body.title.trim();
  }

  if (req.body.is_pinned !== undefined) {
    updates.is_pinned = req.body.is_pinned;
  }

  if (req.body.is_archived !== undefined) {
    updates.is_archived = req.body.is_archived;
  }

  try {
    const db = createUserClient(req.accessToken);

    const conversation =
      await repository.updateConversation(
        db,
        req.user.id,
        id,
        updates
      );

    if (!conversation) {
      return notFound(res);
    }

    return res.json({
      success: true,
      conversation,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

async function deleteConversation(req, res) {
  const { id } = req.params;

  if (!isValidConversationId(id)) {
    return badRequest(res, "Invalid conversation ID.");
  }

  try {
    const db = createUserClient(req.accessToken);

    const conversation =
      await repository.deleteConversation(
        db,
        req.user.id,
        id
      );

    if (!conversation) {
      return notFound(res);
    }

    return res.json({
      success: true,
      message: "Conversation deleted.",
    });
  } catch (error) {
    return handleError(res, error);
  }
}

module.exports = {
  createConversation,
  listConversations,
  getConversation,
  updateConversation,
  deleteConversation,
};
