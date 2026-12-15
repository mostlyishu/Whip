
const Groq = require("groq-sdk");

const AI_CONFIG = require("../config/ai");

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,

  timeout: AI_CONFIG.generationTimeoutMs,

  maxRetries: 0,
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

function buildCompletionOptions(input) {
  return {
    model: AI_CONFIG.model,

    messages: buildMessages(input),

    max_completion_tokens:
      AI_CONFIG.maxCompletionTokens,
  };
}

async function generateResponse(input) {
  const signal = AbortSignal.timeout(
    AI_CONFIG.generationTimeoutMs
  );

  const completion =
    await groq.chat.completions.create(
      buildCompletionOptions(input),
      { signal }
    );

  const content =
    completion.choices[0]?.message?.content;

  if (
    typeof content !== "string" ||
    !content.trim()
  ) {
    throw new Error("EMPTY_AI_RESPONSE");
  }

  return content.slice(
    0,
    AI_CONFIG.maxResponseCharacters
  );
}

async function generateStream(input, signal) {
  const deadlineSignal = AbortSignal.timeout(
    AI_CONFIG.generationTimeoutMs
  );

  const generationSignal = signal
    ? AbortSignal.any([
        signal,
        deadlineSignal,
      ])
    : deadlineSignal;

  return groq.chat.completions.create(
    {
      ...buildCompletionOptions(input),

      stream: true,
    },
    {
      signal: generationSignal,
    }
  );
}

module.exports = {
  generateResponse,
  generateStream,
};
