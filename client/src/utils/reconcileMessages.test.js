
import test from "node:test";
import assert from "node:assert/strict";

import {
  reconcileMessages,
} from "./reconcileMessages.js";

function message(overrides = {}) {
  return {
    id: "message-1",
    requestId: "request-1",
    role: "assistant",
    content: "Saved response",
    status: "completed",
    isStreaming: false,
    ...overrides,
  };
}

test("uses authoritative database content", () => {
  const result = reconcileMessages(
    [message({ content: "Partial response" })],
    [message()]
  );

  assert.equal(result[0].content, "Saved response");
});

test("replaces temporary message identity", () => {
  const result = reconcileMessages(
    [message({ id: "temporary-id" })],
    [message({ id: "database-id" })]
  );

  assert.equal(result[0].id, "database-id");
});

test("preserves partial content during finalization", () => {
  const result = reconcileMessages(
    [message({ content: "Partial response" })],
    [
      message({
        content: "",
        status: "streaming",
        isStreaming: true,
      }),
    ]
  );

  assert.equal(result[0].content, "Partial response");
  assert.equal(result[0].isStreaming, false);
});

test("matches temporary messages by request and role", () => {
  const result = reconcileMessages(
    [
      message({
        id: "temporary-id",
        content: "Partial response",
      }),
    ],
    [
      message({
        id: "database-id",
        content: "",
        status: "streaming",
      }),
    ]
  );

  assert.equal(result[0].id, "database-id");
  assert.equal(result[0].content, "Partial response");
});

test("removes temporary error messages", () => {
  const result = reconcileMessages(
    [
      message(),
      message({
        id: "error-1",
        type: "error",
      }),
    ],
    [message()]
  );

  assert.equal(result.length, 1);
});

test("preserves database message order", () => {
  const stored = [
    message({ id: "first", role: "user" }),
    message({ id: "second" }),
  ];

  const result = reconcileMessages([], stored);

  assert.deepEqual(
    result.map((item) => item.id),
    ["first", "second"]
  );
});

test("does not mutate input messages", () => {
  const local = [message()];
  const stored = [message()];

  const originalLocal = structuredClone(local);
  const originalStored = structuredClone(stored);

  reconcileMessages(local, stored);

  assert.deepEqual(local, originalLocal);
  assert.deepEqual(stored, originalStored);
});

test("handles an empty stored conversation", () => {
  assert.deepEqual(reconcileMessages([], []), []);
});
