
require("dotenv").config();

const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");

const supabaseAdmin = require(
  "../lib/supabaseAdmin"
);

const AI_CONFIG = require("../config/ai");

const {
  beginGeneration,
  finishGeneration,
} = require("../repositories/messageRepository");

async function run() {
  const userId = process.env.TEST_USER_ID;
  const otherUserId = process.env.TEST_OTHER_USER_ID;

  assert.ok(userId, "TEST_USER_ID is required.");
  assert.ok(
    otherUserId,
    "TEST_OTHER_USER_ID is required."
  );
  assert.notEqual(userId, otherUserId);

  let conversationId;

  try {
    const { data: conversation, error } =
      await supabaseAdmin
        .from("conversations")
        .insert({
          user_id: userId,
          title: "Whip Persistence Test",
          model: AI_CONFIG.model,
        })
        .select("id")
        .single();

    if (error) throw error;

    conversationId = conversation.id;

    const requestId = randomUUID();

    const input = {
      userId,
      conversationId,
      requestId,
      content: "Explain PostgreSQL transactions.",
      model: AI_CONFIG.model,
    };

    // Test 1: Atomic message creation.
    const generation = await beginGeneration(input);

    assert.equal(generation.duplicate, false);
    assert.ok(generation.user_message_id);
    assert.ok(generation.assistant_message_id);

    console.log("PASS: Atomic message creation");

    // Test 2: Duplicate request protection.
    const duplicate = await beginGeneration(input);

    assert.equal(duplicate.duplicate, true);

    assert.equal(
      duplicate.user_message_id,
      generation.user_message_id
    );

    assert.equal(
      duplicate.assistant_message_id,
      generation.assistant_message_id
    );

    console.log("PASS: Duplicate request protection");

    // Test 3: Request ID conflict protection.
    await assert.rejects(
      () =>
        beginGeneration({
          ...input,
          content: "Different message",
        }),
      (error) =>
        error.message === "REQUEST_ID_CONFLICT"
    );

    console.log("PASS: Request ID conflict protection");

    // Test 4: Concurrent generation protection.
    await assert.rejects(
      () =>
        beginGeneration({
          ...input,
          requestId: randomUUID(),
        }),
      (error) =>
        error.message === "GENERATION_IN_PROGRESS"
    );

    console.log("PASS: Active generation protection");

    // Test 5: Cross-account generation protection.
    await assert.rejects(
      () =>
        beginGeneration({
          ...input,
          userId: otherUserId,
          requestId: randomUUID(),
        }),
      (error) =>
        error.message === "CONVERSATION_NOT_FOUND"
    );

    console.log("PASS: Cross-account write protection");

    // Test 6: Cross-account finalization protection.
    await assert.rejects(
      () =>
        finishGeneration({
          userId: otherUserId,
          conversationId,
          assistantMessageId:
            generation.assistant_message_id,
          content: "Unauthorized response",
          status: "completed",
        }),
      (error) =>
        error.message === "CONVERSATION_NOT_FOUND"
    );

    console.log(
      "PASS: Cross-account finalization protection"
    );

    // Test 7: Complete the generation.
    const completed = await finishGeneration({
      userId,
      conversationId,
      assistantMessageId:
        generation.assistant_message_id,
      content: "Transactions group database operations.",
      status: "completed",
    });

    assert.equal(completed, true);

    console.log("PASS: Response finalization");

    // Test 8: Prevent overwriting a final response.
    const repeated = await finishGeneration({
      userId,
      conversationId,
      assistantMessageId:
        generation.assistant_message_id,
      content: "Replacement content",
      status: "completed",
    });

    assert.equal(repeated, false);

    console.log("PASS: Finalization protection");

    // Test 9: Verify stored messages.
    const { data: messages, error: readError } =
      await supabaseAdmin
        .from("messages")
        .select("role,content,status,position,request_id")
        .eq("conversation_id", conversationId)
        .order("position", { ascending: true });

    if (readError) throw readError;

    assert.equal(messages.length, 2);

    assert.equal(messages[0].role, "user");
    assert.equal(messages[0].position, 0);
    assert.equal(messages[0].status, "completed");
    assert.equal(messages[0].content, input.content);
    assert.equal(messages[0].request_id, requestId);

    assert.equal(messages[1].role, "assistant");
    assert.equal(messages[1].position, 1);
    assert.equal(messages[1].status, "completed");
    assert.equal(messages[1].request_id, requestId);

    assert.equal(
      messages[1].content,
      "Transactions group database operations."
    );

    console.log("PASS: Stored message integrity");

    console.log("\nAll 9 persistence checks passed.");
  } finally {
    if (conversationId) {
      const { error } = await supabaseAdmin
        .from("conversations")
        .delete()
        .eq("id", conversationId)
        .eq("user_id", userId);

      if (error) {
        console.error("Test cleanup failed.");
        process.exitCode = 1;
      } else {
        console.log("Test conversation cleaned up.");
      }
    }
  }
}

run().catch((error) => {
  console.error(
    "Persistence test failed:",
    error.message
  );

  process.exitCode = 1;
});
