require("dotenv").config();

const express = require("express");
const cors = require("cors");

const { generateResponse } = require("./services/ai");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Whip server is running",
  });
});

app.post("/api/chat", async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Message is required",
      });
    }

    const response = await generateResponse(message);

    res.json({
      success: true,
      response,
    });
  } catch (error) {
    console.error("AI error:", error);

    res.status(500).json({
      success: false,
      message: "Something went wrong while generating the response.",
    });
  }
});

const PORT = 5001;

app.listen(PORT, () => {
  console.log(`Whip server running on http://localhost:${PORT}`);
});