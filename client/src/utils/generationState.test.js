
import test from "node:test";
import assert from "node:assert/strict";

import {
  getGenerationState,
} from "./generationState.js";

function message(overrides = {}) {
  return {
    id: "assistant-1",
    requestId: "request-1",
    role: "assistant",
    content: "Hello from Whip!",
    status: "completed",
    ...overrides,
  };
}

test("detects completed generation", () => {
  const result = getGenerationState(
    [message()],
    "request-1"
  );

  assert.equal(result.status, "completed");
  assert.equal(result.isTerminal, true);
});

test("detects stopped generation", () => {
  const result = getGenerationState(
    [message({ status: "stopped" })],
    "request-1"
  );

  assert.equal(result.status, "stopped");
  assert.equal(result.isTerminal, true);
});

test("detects failed generation", () => {
  const result = getGenerationState(
    [message({ status: "failed" })],
    "request-1"
  );

  assert.equal(result.status, "failed");
  assert.equal(result.isTerminal, true);
});

test("detects active generation", () => {
  const result = getGenerationState(
    [message({ status: "streaming" })],
    "request-1"
  );

  assert.equal(result.status, "streaming");
  assert.equal(result.isTerminal, false);
});

test("handles missing generation", () => {
  const result = getGenerationState(
    [],
    "request-1"
  );

  assert.equal(result.status, "missing");
  assert.equal(result.isTerminal, false);
  assert.equal(result.assistant, null);
});

test("ignores unrelated requests", () => {
  const result = getGenerationState(
    [message({ requestId: "request-2" })],
    "request-1"
  );

  assert.equal(result.status, "missing");
});

test("ignores user messages", () => {
  const result = getGenerationState(
    [message({ role: "user" })],
    "request-1"
  );

  assert.equal(result.status, "missing");
});

test("returns matching assistant record", () => {
  const assistant = message();

  const result = getGenerationState(
    [
      message({ requestId: "request-2" }),
      assistant,
    ],
    "request-1"
  );

  assert.deepEqual(result.assistant, assistant);
});
