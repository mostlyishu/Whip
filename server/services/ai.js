const Groq = require("groq-sdk");

const AI_CONFIG = require("../config/ai");

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

function buildMessages(input) {
  const conversation =
    typeof input === "string"
      ? [
          {
            role: "user",
            content: input,
          },
        ]
      : input;

  return [
    {
      role: "system",
      content: AI_CONFIG.systemPrompt,
    },

    ...conversation.map((message) => ({
      role: message.role,
      content: message.content,
    })),
  ];
}

async function generateResponse(input) {
  const completion =
    await groq.chat.completions.create({
      model: AI_CONFIG.model,

      messages: buildMessages(input),
    });

  return completion.choices[0].message.content;
}

async function generateStream(input, signal) {
  const stream =
    await groq.chat.completions.create(
      {
        model: AI_CONFIG.model,

        messages: buildMessages(input),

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