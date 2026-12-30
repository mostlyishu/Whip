import { test } from "node:test";
import assert from "node:assert/strict";

import {
  searchConversations,
  highlightTitle,
  getConversationTitle,
} from "./searchConversations.js";

const conversations = [
  { id: "1", title: "Learn React" },
  { id: "2", title: "Supabase authentication" },
  { id: "3", title: "Advanced React hooks" },
  { id: "4", title: "Learn C++" },
];

test("searches conversation titles", () => {
  assert.deepEqual(
    searchConversations(conversations, "React")
      .map((item) => item.id),
    ["1", "3"]
  );
});

test("search is case insensitive", () => {
  assert.equal(
    searchConversations(conversations, "REACT")
      .length,
    2
  );
});

test("ignores surrounding query whitespace", () => {
  assert.equal(
    searchConversations(conversations, " react ")
      .length,
    2
  );
});

test("returns all conversations for an empty query", () => {
  assert.deepEqual(
    searchConversations(conversations, ""),
    conversations
  );
});

test("returns no results for unmatched queries", () => {
  assert.deepEqual(
    searchConversations(conversations, "Python"),
    []
  );
});

test("handles special search characters literally", () => {
  assert.deepEqual(
    searchConversations(conversations, "C++")
      .map((item) => item.id),
    ["4"]
  );
});

test("highlights matching title text", () => {
  assert.deepEqual(
    highlightTitle("Learn React", "react"),
    [
      { text: "Learn ", match: false },
      { text: "React", match: true },
    ]
  );
});

test("handles missing conversation titles", () => {
  assert.equal(
    getConversationTitle({ id: "5" }),
    "Untitled chat"
  );
});

test("does not mutate original conversations", () => {
  const original = structuredClone(conversations);

  searchConversations(conversations, "React");

  assert.deepEqual(conversations, original);
});

test("highlights matching text in a message snippet", () => {
  assert.deepEqual(
    highlightTitle(
      "React makes React applications easier.",
      "react"
    ),
    [
      {
        text: "React",
        match: true,
      },
      {
        text: " makes ",
        match: false,
      },
      {
        text: "React",
        match: true,
      },
      {
        text: " applications easier.",
        match: false,
      },
    ]
  );
});

test("highlights literal special characters", () => {
  assert.deepEqual(
    highlightTitle(
      "Learning C++ programming",
      "C++"
    ),
    [
      {
        text: "Learning ",
        match: false,
      },
      {
        text: "C++",
        match: true,
      },
      {
        text: " programming",
        match: false,
      },
    ]
  );
});

test("preserves unmatched message snippets", () => {
  assert.deepEqual(
    highlightTitle(
      "Learning frontend development",
      "Python"
    ),
    [
      {
        text: "Learning frontend development",
        match: false,
      },
    ]
  );
});