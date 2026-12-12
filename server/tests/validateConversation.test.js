
const test = require("node:test");
const assert = require("node:assert/strict");

const {
  isValidConversationId,
  validateCreateConversation,
  validateUpdateConversation,
} = require("../utils/validateConversation");

test("accepts a valid conversation UUID", () => {
  assert.equal(
    isValidConversationId(
      "550e8400-e29b-41d4-a716-446655440000"
    ),
    true
  );
});

test("rejects an invalid conversation UUID", () => {
  assert.equal(
    isValidConversationId("invalid-id"),
    false
  );
});

test("allows creating a default conversation", () => {
  assert.equal(
    validateCreateConversation({}),
    null
  );
});

test("accepts a valid conversation title", () => {
  assert.equal(
    validateCreateConversation({
      title: "Learning PostgreSQL",
    }),
    null
  );
});

test("rejects an empty title", () => {
  assert.ok(
    validateCreateConversation({
      title: "   ",
    })
  );
});

test("rejects an oversized title", () => {
  assert.ok(
    validateCreateConversation({
      title: "a".repeat(201),
    })
  );
});

test("rejects client-supplied ownership", () => {
  assert.ok(
    validateCreateConversation({
      user_id: "another-user",
    })
  );
});

test("accepts a conversation rename", () => {
  assert.equal(
    validateUpdateConversation({
      title: "Updated title",
    }),
    null
  );
});

test("accepts pin and archive updates", () => {
  assert.equal(
    validateUpdateConversation({
      is_pinned: true,
      is_archived: false,
    }),
    null
  );
});

test("rejects non-boolean pin values", () => {
  assert.ok(
    validateUpdateConversation({
      is_pinned: "true",
    })
  );
});

test("rejects an empty update", () => {
  assert.ok(
    validateUpdateConversation({})
  );
});

test("rejects ownership modifications", () => {
  assert.ok(
    validateUpdateConversation({
      user_id: "another-user",
    })
  );
});

test("rejects unsupported model modifications", () => {
  assert.ok(
    validateUpdateConversation({
      model: "unsupported-model",
    })
  );
});

test("rejects invalid request body types", () => {
  assert.ok(validateCreateConversation([]));
  assert.ok(validateUpdateConversation(null));
});
