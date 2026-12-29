import { test } from "node:test";
import assert from "node:assert/strict";

import {
  validateConversationTitle,
} from "./renameConversation.js";

test("accepts a valid title", () => {
  assert.equal(
    validateConversationTitle("Learning React"),
    null
  );
});

test("rejects an empty title", () => {
  assert.notEqual(
    validateConversationTitle(""),
    null
  );
});

test("rejects whitespace-only titles", () => {
  assert.notEqual(
    validateConversationTitle("   "),
    null
  );
});

test("accepts a 200-character title", () => {
  assert.equal(
    validateConversationTitle("a".repeat(200)),
    null
  );
});

test("rejects titles exceeding 200 characters", () => {
  assert.notEqual(
    validateConversationTitle("a".repeat(201)),
    null
  );
});

test("rejects non-string titles", () => {
  assert.notEqual(
    validateConversationTitle(null),
    null
  );
});

test("accepts titles with surrounding whitespace", () => {
  assert.equal(
    validateConversationTitle(" My conversation "),
    null
  );
});