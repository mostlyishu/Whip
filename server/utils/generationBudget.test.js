
const test = require("node:test");

const assert = require("node:assert/strict");

const appendWithinBudget = require(
  "./generationBudget"
);

test("accepts content within the budget", () => {
  const result = appendWithinBudget(
    "Hello",
    " world",
    20
  );

  assert.equal(result.content, "Hello world");
  assert.equal(result.acceptedContent, " world");
  assert.equal(result.limitReached, false);
});

test("detects an exact budget match", () => {
  const result = appendWithinBudget(
    "Hello",
    "!",
    6
  );

  assert.equal(result.content, "Hello!");
  assert.equal(result.limitReached, true);
});

test("truncates oversized incoming content", () => {
  const result = appendWithinBudget(
    "Hello",
    " world",
    8
  );

  assert.equal(result.content, "Hello wo");
  assert.equal(result.acceptedContent, " wo");
  assert.equal(result.limitReached, true);
});

test("rejects content when budget is exhausted", () => {
  const result = appendWithinBudget(
    "Hello",
    " world",
    5
  );

  assert.equal(result.content, "Hello");
  assert.equal(result.acceptedContent, "");
  assert.equal(result.limitReached, true);
});

test("handles empty existing content", () => {
  const result = appendWithinBudget(
    "",
    "Whip",
    10
  );

  assert.equal(result.content, "Whip");
  assert.equal(result.limitReached, false);
});

test("handles empty incoming content", () => {
  const result = appendWithinBudget(
    "Whip",
    "",
    10
  );

  assert.equal(result.content, "Whip");
  assert.equal(result.acceptedContent, "");
  assert.equal(result.limitReached, false);
});

test("handles a zero character budget", () => {
  const result = appendWithinBudget(
    "",
    "Whip",
    0
  );

  assert.equal(result.content, "");
  assert.equal(result.limitReached, true);
});

test("does not split a Unicode surrogate pair", () => {
  const result = appendWithinBudget(
    "Hi",
    "😀",
    3
  );

  assert.equal(result.content, "Hi");
  assert.equal(result.acceptedContent, "");
  assert.equal(result.limitReached, true);
});
