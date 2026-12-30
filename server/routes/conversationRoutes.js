
const express = require("express");

const requireAuth = require("../middleware/requireAuth");

const conversationController = require(
  "../controllers/conversationController"
);

const messageController = require(
  "../controllers/messageController"
);

const generationController = require(
  "../controllers/generationController"
);
const searchConversationController = require(
  "../controllers/conversationSearchController"
);

const {
  conversationReadLimiter,
  conversationWriteLimiter,
  generationLimiter,
} = require("../middleware/rateLimiters");

const router = express.Router();

router.use(requireAuth);
router.post(
  "/search",
  conversationReadLimiter,
  searchConversationController
);

router.post(
  "/",
  conversationWriteLimiter,
  conversationController.createConversation
);

router.get(
  "/",
  conversationReadLimiter,
  conversationController.listConversations
);

router.get(
  "/:id",
  conversationReadLimiter,
  conversationController.getConversation
);

router.patch(
  "/:id",
  conversationWriteLimiter,
  conversationController.updateConversation
);

router.delete(
  "/:id",
  conversationWriteLimiter,
  conversationController.deleteConversation
);

router.get(
  "/:id/messages",
  conversationReadLimiter,
  messageController.listMessages
);

router.post(
  "/:id/stream",
  generationLimiter,
  generationController.streamGeneration
);
router.get(
  "/:id/generations/:requestId",
  conversationReadLimiter,
  messageController.getGenerationStatus
);
module.exports = router;
