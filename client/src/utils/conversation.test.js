import { test } from "node:test";
import assert from "node:assert/strict";

import { buildConversation } from "./conversation.js";

test("preserves normal conversation", () => {
  const messages = [
    { role: "user", content: "Hello" },
    { role: "assistant", content: "Hi!" },
    { role: "user", content: "How are you?" },
  ];

  assert.deepEqual(
    buildConversation(messages),
    messages
  );
});

test("removes UI metadata", () => {
  const messages = [
    {
      id: "123",
      role: "user",
      content: "Hello",
    },
  ];

  assert.deepEqual(
    buildConversation(messages),
    [{ role: "user", content: "Hello" }]
  );
});

test("excludes failed and stopped responses", () => {
  const messages = [
    { role: "user", content: "Hello" },
    {
      role: "assistant",
      content: "Partial response",
      isStopped: true,
    },
    {
      role: "assistant",
      content: "Failed response",
      isFailed: true,
    },
    {
      role: "assistant",
      content: "Error",
      type: "error",
    },
    { role: "user", content: "Try again" },
  ];

  assert.equal(
    buildConversation(messages).length,
    2
  );
});

test("respects maximum message count", () => {
  const messages = Array.from(
    { length: 101 },
    (_, index) => ({
      role: index % 2 === 0
        ? "user"
        : "assistant",
      content: `Message ${index}`,
    })
  );

  const result = buildConversation(messages);

  assert.ok(result.length <= 40);

  assert.equal(
    result.at(-1).content,
    "Message 100"
  );

  assert.equal(result[0].role, "user");
});

test("respects total character budget", () => {
  const messages = Array.from(
    { length: 11 },
    (_, index) => ({
      role: index % 2 === 0
        ? "user"
        : "assistant",
      content: "a".repeat(10000),
    })
  );

  const result = buildConversation(messages);

  const total = result.reduce(
    (sum, message) =>
      sum + message.content.length,
    0
  );

  assert.ok(total <= 60000);
  assert.equal(result.at(-1).role, "user");
});

test("does not mutate original messages", () => {
  const messages = [
    { role: "user", content: "Hello" },
    { role: "assistant", content: "Hi" },
    { role: "user", content: "Continue" },
  ];

  const original = structuredClone(messages);

  buildConversation(messages);

  assert.deepEqual(messages, original);
});