
import test from "node:test";
import assert from "node:assert/strict";

import {
  toClientMessage,
  toClientMessages,
} from "./messageAdapter.js";

function createMessage(overrides = {}) {
  return {
    id: "message-1",
    conversation_id: "conversation-1",
    request_id: "request-1",
    role: "assistant",
    content: "Hello from Whip!",
    status: "completed",
    position: 1,
    model: "test-model",
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

test("preserves message identity and content", () => {
  const message = toClientMessage(createMessage());

  assert.equal(message.id, "message-1");
  assert.equal(message.content, "Hello from Whip!");
  assert.equal(message.requestId, "request-1");
  assert.equal(message.conversationId, "conversation-1");
});

test("maps completed status", () => {
  const message = toClientMessage(createMessage());

  assert.equal(message.isStreaming, false);
  assert.equal(message.isStopped, false);
  assert.equal(message.isFailed, false);
});

test("maps streaming status", () => {
  const message = toClientMessage(
    createMessage({ status: "streaming" })
  );

  assert.equal(message.isStreaming, true);
});

test("maps stopped status", () => {
  const message = toClientMessage(
    createMessage({ status: "stopped" })
  );

  assert.equal(message.isStopped, true);
  assert.equal(message.isStreaming, false);
});

test("maps failed status", () => {
  const message = toClientMessage(
    createMessage({ status: "failed" })
  );

  assert.equal(message.isFailed, true);
  assert.equal(message.isStreaming, false);
});

test("preserves partial response content", () => {
  const message = toClientMessage(
    createMessage({
      status: "stopped",
      content: "This is a partial response",
    })
  );

  assert.equal(
    message.content,
    "This is a partial response"
  );
});

test("sorts messages by database position", () => {
  const messages = toClientMessages([
    createMessage({ id: "second", position: 1 }),
    createMessage({ id: "first", position: 0 }),
  ]);

  assert.equal(messages[0].id, "first");
  assert.equal(messages[1].id, "second");
});

test("does not mutate original messages", () => {
  const messages = [
    createMessage({ position: 2 }),
    createMessage({ position: 1 }),
  ];

  const original = structuredClone(messages);

  toClientMessages(messages);

  assert.deepEqual(messages, original);
});

test("handles an empty conversation", () => {
  assert.deepEqual(toClientMessages([]), []);
});
