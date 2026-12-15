
const AI_CONFIG = require("../config/ai");

const createUserClient = require(
  "../lib/createUserClient"
);

const messageRepository = require(
  "../repositories/messageRepository"
);

const buildStoredContext = require(
  "../utils/buildStoredContext"
);

const validateMessages = require(
  "../utils/validateMessages"
);

const validateGeneration = require(
  "../utils/validateGeneration"
);

const {
  isValidConversationId,
} = require("../utils/validateConversation");

const appendWithinBudget = require(
  "../utils/generationBudget"
);

const { generateStream } = require("../services/ai");

async function streamGeneration(req, res) {
  const conversationId = req.params.id;
  const userId = req.user.id;

  if (!isValidConversationId(conversationId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid conversation ID.",
    });
  }

  const validationError = validateGeneration(req.body);

  if (validationError) {
    return res.status(400).json({
      success: false,
      message: validationError,
    });
  }

  const { requestId, message } = req.body;

  const controller = new AbortController();

  let assistantMessageId = null;
  let assistantContent = "";
  let finalStatus = "failed";
  let failure = null;
  let deadlineTimer = null;
  let timedOut = false;
  let outputLimitReached = false;

  function handleDisconnect() {
    if (!res.writableEnded) {
      controller.abort();
    }
  }

  function writeEvent(event) {
    if (!res.destroyed && !res.writableEnded) {
      res.write(JSON.stringify(event) + "\n");
    }
  }

  res.on("close", handleDisconnect);

  try {
    const db = createUserClient(req.accessToken);

    const generation =
      await messageRepository.beginGeneration({
        userId,
        conversationId,
        requestId,
        content: message.trim(),
        model: AI_CONFIG.model,
      });

    if (generation.duplicate) {
      return res.status(409).json({
        success: false,
        message: "This request already exists.",
        code: "DUPLICATE_REQUEST",
      });
    }

    assistantMessageId =
      generation.assistant_message_id;

    if (controller.signal.aborted) {
      finalStatus = "stopped";
      return;
    }

    const storedMessages =
      await messageRepository.getRecentContext(
        db,
        conversationId
      );

    const context =
      buildStoredContext(storedMessages);

    const contextError = validateMessages(context);

    if (contextError) {
      throw new Error("INVALID_STORED_CONTEXT");
    }

    res.setHeader(
      "Content-Type",
      "application/x-ndjson; charset=utf-8"
    );

    res.setHeader(
      "Cache-Control",
      "no-store, no-transform"
    );

    res.setHeader("X-Accel-Buffering", "no");

    res.flushHeaders();

    writeEvent({
      type: "start",
      conversationId,
      requestId,
      userMessageId: generation.user_message_id,
      assistantMessageId,
    });

      deadlineTimer = setTimeout(() => {
          timedOut = true;

          controller.abort();
      }, AI_CONFIG.generationTimeoutMs);

      const stream = await generateStream(
          context,
          controller.signal
      );

    
for await (const chunk of stream) {
  if (
    controller.signal.aborted ||
    res.destroyed
  ) {
    break;
  }

  const content =
    chunk.choices[0]?.delta?.content;

  if (
    typeof content === "string" &&
    content
  ) {
    const budget = appendWithinBudget(
      assistantContent,
      content,
      AI_CONFIG.maxResponseCharacters
    );

    assistantContent = budget.content;

    if (budget.acceptedContent) {
      writeEvent({
        type: "delta",
        content: budget.acceptedContent,
      });
    }

    if (budget.limitReached) {
      outputLimitReached = true;

      controller.abort();

      break;
    }
  }
}


    if (timedOut || outputLimitReached) {
  finalStatus = "stopped";
} else if (controller.signal.aborted) {
  finalStatus = "stopped";
} else {
  finalStatus = "completed";
}

    if (
      finalStatus === "completed" &&
      !assistantContent.trim()
    ) {
      throw new Error("EMPTY_AI_RESPONSE");
    }
  } catch (error) {
  if (
    timedOut ||
    outputLimitReached ||
    controller.signal.aborted
  ) {
    finalStatus = "stopped";
    failure = null;
  } else {
    finalStatus = "failed";
    failure = error;
  }
} finally {
    if (deadlineTimer !== null) {
  clearTimeout(deadlineTimer);
}
    try {
      if (assistantMessageId) {
        const saved =
          await messageRepository.finishGeneration({
            userId,
            conversationId,
            assistantMessageId,
            content: assistantContent,
            status: finalStatus,
          });

        if (!saved) {
          throw new Error("FINALIZATION_CONFLICT");
        }
      }

      if (!res.destroyed && !res.writableEnded) {
        if (failure) {
          if (res.headersSent) {
            writeEvent({
              type: "error",
              message:
                "Whip couldn't complete the response.",
            });
          } else {
            const knownErrors = {
              CONVERSATION_NOT_FOUND: 404,
              GENERATION_IN_PROGRESS: 409,
              REQUEST_ID_CONFLICT: 409,
            };

            const status =
              knownErrors[failure.message] || 500;

            return res.status(status).json({
              success: false,
              message:
                status === 404
                  ? "Conversation not found."
                  : status === 409
                    ? "Generation request conflict."
                    : "Unable to generate a response.",
            });
          }
        } else if (assistantMessageId) {
          writeEvent({
            type: "done",
            assistantMessageId,
            status: finalStatus,
          });
        }
      }
    } catch (error) {
      console.error(
        "Generation finalization failed:",
        error.code || error.name
      );

      if (!res.destroyed && !res.writableEnded) {
        if (res.headersSent) {
          writeEvent({
            type: "error",
            message: "Unable to save the response.",
          });
        } else {
          res.status(500).json({
            success: false,
            message: "Unable to save the response.",
          });
        }
      }
    } finally {
      res.removeListener("close", handleDisconnect);

      if (!res.destroyed && !res.writableEnded) {
        res.end();
      }
    }
  }
}

module.exports = {
  streamGeneration,
};
