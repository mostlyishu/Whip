const Groq = require("groq-sdk");

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const MODEL = "openai/gpt-oss-20b";

const SYSTEM_PROMPT =
  "You are Whip, a helpful, clear, and intelligent AI assistant.";

function buildMessages(message) {
  return [
    {
      role: "system",
      content: SYSTEM_PROMPT,
    },
    {
      role: "user",
      content: message,
    },
  ];
}

// Traditional response
async function generateResponse(message) {
  const completion =
    await groq.chat.completions.create({
      model: MODEL,
      messages: buildMessages(message),
    });

  return completion.choices[0].message.content;
}

// Streaming response
async function generateStream(message, signal) {
  const stream =
    await groq.chat.completions.create(
      {
        model: MODEL,
        messages: buildMessages(message),
        stream: true,
      },
      {
        signal,
      }
    );

  return stream;
}

module.exports = {
  generateResponse,
  generateStream,
};