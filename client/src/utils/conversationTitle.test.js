import test from "node:test";
import assert from "node:assert/strict";

import {
  createConversationTitle,
  MAX_TITLE_LENGTH,
} from "./conversationTitle.js";

test("creates a title from the first message", () => {
  assert.equal(
    createConversationTitle(
      "Explain binary search"
    ),
    "Explain binary search"
  );
});

test("normalizes unnecessary whitespace", () => {
  assert.equal(
    createConversationTitle(
      "  Learn   React\nhooks  "
    ),
    "Learn React hooks"
  );
});

test("handles empty messages", () => {
  assert.equal(
    createConversationTitle("   "),
    "New chat"
  );
});

test("handles invalid input", () => {
  assert.equal(
    createConversationTitle(null),
    "New chat"
  );
});

test("preserves titles within the limit", () => {
  const message = "a".repeat(MAX_TITLE_LENGTH);

  assert.equal(
    createConversationTitle(message),
    message
  );
});

test("truncates long messages", () => {
  const title = createConversationTitle(
    "a".repeat(100)
  );

  assert.equal(
    title.length,
    MAX_TITLE_LENGTH
  );

  assert.ok(title.endsWith("…"));
});

test("avoids cutting words where possible", () => {
  const prefix =
    "Explain how React state management works";

  const message =
    prefix + " " + "x".repeat(40);

  assert.equal(
    createConversationTitle(message),
    prefix + "…"
  );
});

test("preserves Unicode code points", () => {
  const title = createConversationTitle(
    "🚀".repeat(65)
  );

  assert.equal(
    title,
    "🚀".repeat(59) + "…"
  );
});