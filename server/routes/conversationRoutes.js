
const express = require("express");

const requireAuth = require(
  "../middleware/requireAuth"
);
const messageController = require(
  "../controllers/messageController"
);

const controller = require(
  "../controllers/conversationController"
);

const generationController = require(
  "../controllers/generationController"
);

const router = express.Router();

router.use(requireAuth);

router.post(
  "/",
  controller.createConversation
);

router.get(
  "/",
  controller.listConversations
);

router.get(
  "/:id",
  controller.getConversation
);

router.patch(
  "/:id",
  controller.updateConversation
);

router.delete(
  "/:id",
  controller.deleteConversation
);
router.get(
  "/:id/messages",
  messageController.listMessages
);
router.post(
  "/:id/stream",
  generationController.streamGeneration
);

module.exports = router;
