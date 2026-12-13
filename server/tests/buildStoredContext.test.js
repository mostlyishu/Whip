
const test = require("node:test");
const assert = require("node:assert/strict");

const buildStoredContext = require(
  "../utils/buildStoredContext"
);

const AI_CONFIG = require("../config/ai");

function message(role, content, status = "completed") {
  return { role, content, status };
}

test("restores chronological order", () => {
  const result = buildStoredContext([
    message("user", "Follow-up"),
    message("assistant", "Hello"),
    message("user", "Hi"),
  ]);

  assert.deepEqual(result, [
    { role: "user", content: "Hi" },
    { role: "assistant", content: "Hello" },
    { role: "user", content: "Follow-up" },
  ]);
});

test("excludes unfinished messages", () => {
  const result = buildStoredContext([
    message("assistant", "", "streaming"),
    message("user", "Latest question"),
    message("assistant", "Partial", "stopped"),
    message("assistant", "Error", "failed"),
    message("user", "Previous question"),
  ]);

  assert.equal(result.length, 2);
  assert.ok(result.every((item) => item.role === "user"));
});

test("removes leading assistant messages", () => {
  const result = buildStoredContext([
    message("user", "Question"),
    message("assistant", "Old answer"),
  ]);

  assert.deepEqual(result, [
    { role: "user", content: "Question" },
  ]);
});

test("enforces message count limit", () => {
  const messages = Array.from(
    { length: 100 },
    (_, index) => message("user", `Message ${index}`)
  );

  const result = buildStoredContext(messages);

  assert.equal(
    result.length,
    AI_CONFIG.maxHistoryMessages
  );
});

test("enforces context character limit", () => {
  const messages = Array.from(
    { length: 10 },
    () => message("user", "a".repeat(20000))
  );

  const result = buildStoredContext(messages);

  const total = result.reduce(
    (sum, item) => sum + item.content.length,
    0
  );

  assert.ok(
    total <= AI_CONFIG.maxContextCharacters
  );

  assert.equal(result.length, 3);
});

test("does not mutate original messages", () => {
  const messages = [
    message("user", "Latest"),
    message("user", "Previous"),
  ];

  const original = structuredClone(messages);

  buildStoredContext(messages);

  assert.deepEqual(messages, original);
});
