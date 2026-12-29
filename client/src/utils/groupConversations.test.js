import test from "node:test";
import assert from "node:assert/strict";

import {
  groupConversations,
} from "./groupConversations.js";

const now = new Date(2026, 11, 29, 12);

function createConversation(
  id,
  daysAgo,
  overrides = {}
) {
  const date = new Date(now);

  date.setDate(date.getDate() - daysAgo);

  return {
    id,
    title: id,
    updated_at: date.toISOString(),
    is_pinned: false,
    ...overrides,
  };
}

test("groups conversations by activity date", () => {
  const groups = groupConversations(
    [
      createConversation("older", 10),
      createConversation("recent", 4),
      createConversation("yesterday", 1),
      createConversation("today", 0),
    ],
    now
  );

  assert.deepEqual(
    groups.map((group) => group.id),
    ["today", "yesterday", "recent", "older"]
  );
});

test("places pinned conversations first", () => {
  const groups = groupConversations(
    [
      createConversation("today", 0),
      createConversation("pinned", 20, {
        is_pinned: true,
      }),
    ],
    now
  );

  assert.equal(groups[0].id, "pinned");

  assert.equal(
    groups[0].conversations[0].id,
    "pinned"
  );
});

test("does not duplicate pinned conversations", () => {
  const groups = groupConversations(
    [
      createConversation("pinned", 0, {
        is_pinned: true,
      }),
    ],
    now
  );

  assert.equal(groups.length, 1);
  assert.equal(groups[0].id, "pinned");
});

test("sorts newest conversations first", () => {
  const older = createConversation("older", 3);
  const newer = createConversation("newer", 2);

  const groups = groupConversations(
    [older, newer],
    now
  );

  assert.equal(
    groups[0].conversations[0].id,
    "newer"
  );
});

test("falls back to creation date", () => {
  const groups = groupConversations(
    [
      {
        id: "chat",
        updated_at: null,
        created_at: now.toISOString(),
      },
    ],
    now
  );

  assert.equal(groups[0].id, "today");
});

test("handles invalid dates", () => {
  const groups = groupConversations(
    [
      {
        id: "chat",
        updated_at: "invalid",
      },
    ],
    now
  );

  assert.equal(groups[0].id, "older");
});

test("does not mutate the original array", () => {
  const conversations = [
    createConversation("older", 5),
    createConversation("newer", 2),
  ];

  const original = JSON.stringify(conversations);

  groupConversations(conversations, now);

  assert.equal(
    JSON.stringify(conversations),
    original
  );
});

test("handles empty history", () => {
  assert.deepEqual(
    groupConversations([], now),
    []
  );
});