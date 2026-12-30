const test = require("node:test");
const assert = require("node:assert/strict");

const validateConversationSearch = require(
  "../utils/validateConversationSearch"
);

test("accepts a valid search query", () => {
  assert.deepEqual(
    validateConversationSearch({
      query: "React",
    }),
    {
      query: "React",
      limit: 25,
      offset: 0,
    }
  );
});

test("trims surrounding whitespace", () => {
  assert.equal(
    validateConversationSearch({
      query: "  Supabase  ",
    }).query,
    "Supabase"
  );
});

test("accepts custom pagination", () => {
  assert.deepEqual(
    validateConversationSearch({
      query: "JavaScript",
      limit: 10,
      offset: 20,
    }),
    {
      query: "JavaScript",
      limit: 10,
      offset: 20,
    }
  );
});

test("rejects an empty query", () => {
  assert.ok(
    validateConversationSearch({
      query: "",
    }).error
  );
});

test("rejects a query containing one character", () => {
  assert.ok(
    validateConversationSearch({
      query: "a",
    }).error
  );
});

test("rejects oversized queries", () => {
  assert.ok(
    validateConversationSearch({
      query: "a".repeat(201),
    }).error
  );
});

test("rejects non-string queries", () => {
  assert.ok(
    validateConversationSearch({
      query: 123,
    }).error
  );
});

test("accepts special search characters", () => {
  assert.equal(
    validateConversationSearch({
      query: "C++",
    }).query,
    "C++"
  );
});

test("rejects invalid limits", () => {
  assert.ok(
    validateConversationSearch({
      query: "React",
      limit: 51,
    }).error
  );
});

test("rejects negative offsets", () => {
  assert.ok(
    validateConversationSearch({
      query: "React",
      offset: -1,
    }).error
  );
});

test("rejects client-supplied ownership", () => {
  assert.ok(
    validateConversationSearch({
      query: "React",
      user_id: "another-user",
    }).error
  );
});

test("rejects invalid request bodies", () => {
  assert.ok(
    validateConversationSearch(null).error
  );

  assert.ok(
    validateConversationSearch([]).error
  );
});