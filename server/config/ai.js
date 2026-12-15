const AI_CONFIG = {
  model: "openai/gpt-oss-20b",

  systemPrompt:
    "You are Whip, a helpful, clear, and intelligent AI assistant.",

  maxMessageLength: 20000,

  maxHistoryMessages: 40,

  maxContextCharacters: 60000,

  maxCompletionTokens: 4096,

  maxResponseCharacters: 20000,

  generationTimeoutMs: 90000,
};

module.exports = AI_CONFIG;