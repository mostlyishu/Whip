
const test = require("node:test");
const assert = require("node:assert/strict");

const validateMessages = require(
  "../utils/validateMessages"
);

const AI_CONFIG = require("../config/ai");

test("accepts valid messages", () => {
  assert.equal(
    validateMessages([
      { role: "user", content: "Hello Whip" },
    ]),
    null
  );
});

test("rejects empty conversations", () => {
  assert.ok(validateMessages([]));
});

test("rejects non-array conversations", () => {
  assert.ok(validateMessages("Hello"));
});

test("rejects invalid message roles", () => {
  assert.ok(
    validateMessages([
      { role: "system", content: "Invalid role" },
    ])
  );
});

test("rejects numeric message content", () => {
  assert.ok(
    validateMessages([
      { role: "user", content: 123 },
    ])
  );
});

test("rejects blank message content", () => {
  assert.ok(
    validateMessages([
      { role: "user", content: "   " },
    ])
  );
});

test("rejects oversized messages", () => {
  assert.ok(
    validateMessages([
      {
        role: "user",
        content: "a".repeat(
          AI_CONFIG.maxMessageLength + 1
        ),
      },
    ])
  );
});

test("rejects excessive message counts", () => {
  const messages = Array.from(
    {
      length: AI_CONFIG.maxHistoryMessages + 1,
    },
    () => ({
      role: "user",
      content: "Hello",
    })
  );

  assert.ok(validateMessages(messages));
});

test("rejects excessive conversation context", () => {
  const messages = Array.from(
    {
      length:
        Math.floor(
          AI_CONFIG.maxContextCharacters /
            AI_CONFIG.maxMessageLength
        ) + 1,
    },
    () => ({
      role: "user",
      content: "a".repeat(
        AI_CONFIG.maxMessageLength
      ),
    })
  );

  assert.ok(validateMessages(messages));
});

test("requires the last message to be from the user", () => {
  assert.ok(
    validateMessages([
      { role: "user", content: "Hello" },
      { role: "assistant", content: "Hi" },
    ])
  );
});
