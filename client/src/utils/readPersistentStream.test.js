import test from "node:test";
import assert from "node:assert/strict";
import { ReadableStream } from "node:stream/web";
import { TextEncoder } from "node:util";

import { readPersistentStream } from "./readPersistentStream.js";

const conversationId = "conversation-1";
const requestId = "request-1";
const assistantMessageId = "assistant-1";

const startEvent = {
  type: "start",
  conversationId,
  requestId,
  userMessageId: "user-1",
  assistantMessageId,
};

const doneEvent = {
  type: "done",
  assistantMessageId,
  status: "completed",
};

function delta(content) {
  return {
    type: "delta",
    content,
  };
}

function line(event) {
  return JSON.stringify(event) + "\n";
}

function createStream(chunks) {
  const encoder = new TextEncoder();

  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(
          typeof chunk === "string"
            ? encoder.encode(chunk)
            : chunk
        );
      }

      controller.close();
    },
  });
}

function parse(chunks, callbacks = {}) {
  return readPersistentStream(
    createStream(chunks),
    {
      conversationId,
      requestId,
      ...callbacks,
    }
  );
}

// Successful streaming tests

test("parses a completed response", async () => {
  let content = "";
  const events = [];

  const result = await parse(
    [
      line(startEvent),
      line(delta("Hello ")),
      line(delta("Ishu!")),
      line(doneEvent),
    ],
    {
      onStart: () => events.push("start"),

      onDelta: (text) => {
        content += text;
        events.push("delta");
      },

      onDone: () => events.push("done"),
    }
  );

  assert.equal(content, "Hello Ishu!");
  assert.equal(result.status, "completed");

  assert.deepEqual(events, [
    "start",
    "delta",
    "delta",
    "done",
  ]);
});

test("handles fragmented JSON chunks", async () => {
  let content = "";

  const text =
    line(startEvent) +
    line(delta("Hello Whip")) +
    line(doneEvent);

  await parse(text.split(""), {
    onDelta: (value) => {
      content += value;
    },
  });

  assert.equal(content, "Hello Whip");
});

test("preserves fragmented Unicode characters", async () => {
  const message = "Namaste नमस्ते 🚀";

  const bytes = new TextEncoder().encode(
    line(startEvent) +
      line(delta(message)) +
      line(doneEvent)
  );

  let content = "";

  await parse(
    Array.from(
      bytes,
      (byte) => Uint8Array.of(byte)
    ),
    {
      onDelta: (value) => {
        content += value;
      },
    }
  );

  assert.equal(content, message);
});

test("handles missing final newline", async () => {
  const result = await parse([
    line(startEvent),
    line(delta("Hello")),
    JSON.stringify(doneEvent),
  ]);

  assert.equal(result.status, "completed");
});

test("ignores empty lines", async () => {
  const result = await parse([
    "\n\n",
    line(startEvent),
    "\n",
    line(delta("Hello")),
    "\n\n",
    line(doneEvent),
  ]);

  assert.equal(result.status, "completed");
});

test("handles a stopped generation", async () => {
  const result = await parse([
    line(startEvent),
    line(delta("Partial response")),
    line({
      ...doneEvent,
      status: "stopped",
    }),
  ]);

  assert.equal(result.status, "stopped");
});

// Invalid streaming event tests

const invalidCases = [
  [
    "rejects delta before start",
    [line(delta("Hello"))],
  ],

  [
    "rejects duplicate start events",
    [
      line(startEvent),
      line(startEvent),
    ],
  ],

  [
    "rejects incorrect request ID",
    [
      line({
        ...startEvent,
        requestId: "wrong-request",
      }),
    ],
  ],

  [
    "rejects incorrect conversation ID",
    [
      line({
        ...startEvent,
        conversationId: "wrong-conversation",
      }),
    ],
  ],

  [
    "rejects malformed JSON",
    [
      line(startEvent),
      "{invalid-json}\n",
    ],
  ],

  [
    "rejects incorrect assistant message ID",
    [
      line(startEvent),
      line({
        ...doneEvent,
        assistantMessageId: "wrong-assistant",
      }),
    ],
  ],

  [
    "rejects invalid completion status",
    [
      line(startEvent),
      line({
        ...doneEvent,
        status: "unknown",
      }),
    ],
  ],

  [
    "rejects invalid delta content",
    [
      line(startEvent),
      line(delta(123)),
    ],
  ],

  [
    "rejects unknown streaming events",
    [
      line(startEvent),
      line({ type: "unknown" }),
    ],
  ],
];

for (const [name, chunks] of invalidCases) {
  test(name, async () => {
    await assert.rejects(
      () => parse(chunks),
      { code: "STREAM_ERROR" }
    );
  });
}

// Error and cleanup tests

test("handles server streaming errors", async () => {
  await assert.rejects(
    () =>
      parse([
        line(startEvent),
        line({
          type: "error",
          message: "Generation failed.",
        }),
      ]),
    {
      code: "STREAM_ERROR",
      message: "Generation failed.",
    }
  );
});

test("detects interrupted streams", async () => {
  await assert.rejects(
    () =>
      parse([
        line(startEvent),
        line(delta("Incomplete response")),
      ]),
    {
      code: "STREAM_INTERRUPTED",
    }
  );
});

test("releases reader lock after failure", async () => {
  const body = createStream([
    line(startEvent),
    "{invalid-json}\n",
  ]);

  await assert.rejects(
    () =>
      readPersistentStream(body, {
        conversationId,
        requestId,
      }),
    {
      code: "STREAM_ERROR",
    }
  );

  assert.equal(body.locked, false);
});