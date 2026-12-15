require("dotenv").config();


const express = require("express");
const cors = require("cors");
const requireAuth = require("./middleware/requireAuth");
const validateMessages = require(
  "./utils/validateMessages"
);
const conversationRoutes = require(
  "./routes/conversationRoutes"
);

const {
  generateResponse,
  generateStream,
} = require("./services/ai");
const app = express();
const {
  globalLimiter,
  generationLimiter,
} = require("./middleware/rateLimiters");

app.use(
  cors({
    origin:
      process.env.CLIENT_URL ||
      "http://localhost:5173",

    methods: [
      "GET",
      "POST",
      "PATCH",
      "DELETE",
      "OPTIONS",
    ],

    allowedHeaders: [
      "Content-Type",
      "Authorization",
    ],
  })
);
app.use("/api", globalLimiter);
app.use(express.json({ limit: "512kb" }));

app.use(
  "/api/conversations",
  conversationRoutes
);

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Whip server is running",
  });
});


app.post(
  "/api/chat",
  requireAuth,
  generationLimiter,
  async (req, res) => {
  try {
    const { message } = req.body || {};

    const conversation = [
      {
        role: "user",
        content: message,
      },
    ];

    const validationError =
      validateMessages(conversation);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const response = await generateResponse(
      conversation
    );

    res.json({
      success: true,
      response,
    });
  } catch (error) {
    console.error("AI generation error:", error.name);

    res.status(500).json({
      success: false,
      message:
        "Something went wrong while generating the response.",
    });
  }
});

app.post(
  "/api/chat/stream",
  requireAuth,
  generationLimiter,
  async (req, res) => {
  const { message, messages } = req.body || {};

  const conversation =
    messages !== undefined
      ? messages
      : [
          {
            role: "user",
            content: message,
          },
        ];

  const validationError =
    validateMessages(conversation);

  if (validationError) {
    return res.status(400).json({
      success: false,
      message: validationError,
    });
  }

  const controller = new AbortController();

  function handleDisconnect() {
    if (!res.writableEnded) {
      controller.abort();
    }
  }

  res.on("close", handleDisconnect);

  try {
    res.setHeader(
      "Content-Type",
      "application/x-ndjson; charset=utf-8"
    );

    res.setHeader(
      "Cache-Control",
      "no-cache, no-transform"
    );

    res.setHeader(
      "X-Accel-Buffering",
      "no"
    );

    res.flushHeaders();

    const stream = await generateStream(
      conversation,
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

      if (content) {
        res.write(
          JSON.stringify({
            type: "delta",
            content,
          }) + "\n"
        );
      }
    }

    if (
      !controller.signal.aborted &&
      !res.destroyed
    ) {
      res.write(
        JSON.stringify({
          type: "done",
        }) + "\n"
      );
    }
  } catch (error) {
    if (!controller.signal.aborted) {
      console.error("Streaming error:", error);

      if (!res.destroyed) {
        res.write(
          JSON.stringify({
            type: "error",
            message:
              "Whip couldn't complete the response.",
          }) + "\n"
        );
      }
    }
  } finally {
    res.removeListener(
      "close",
      handleDisconnect
    );

    if (
      !res.destroyed &&
      !res.writableEnded
    ) {
      res.end();
    }
  }
});

const PORT = process.env.PORT || 5001;
app.get("/api/auth/me", requireAuth, (req, res) => {
  res.json({
    success: true,
    user: req.user,
  });
});
app.listen(PORT, () => {
  console.log(`Whip server running on http://localhost:${PORT}`);
});