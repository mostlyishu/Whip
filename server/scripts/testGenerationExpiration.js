
require("dotenv").config();

const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");

const admin = require("../lib/supabaseAdmin");

const AI_CONFIG = require("../config/ai");

const {
  beginGeneration,
  finishGeneration,
} = require("../repositories/messageRepository");

async function run() {
  const userId = process.env.TEST_USER_ID;

  if (!userId) {
    throw new Error("Missing TEST_USER_ID");
  }

  let conversationId;

  try {
    const { data, error } = await admin
      .from("conversations")
      .insert({
        user_id: userId,
        title: "Generation expiration test",
        model: AI_CONFIG.model,
      })
      .select("id")
      .single();

    if (error) throw error;

    conversationId = data.id;

    const firstRequest = {
      userId,
      conversationId,
      requestId: randomUUID(),
      content: "First test message",
      model: AI_CONFIG.model,
    };

    const first = await beginGeneration(
      firstRequest
    );

    assert.equal(first.duplicate, false);

    console.log("PASS: Generation created");

    const {
      data: activeMessage,
      error: activeError,
    } = await admin
      .from("messages")
      .select("status, generation_expires_at")
      .eq("id", first.assistant_message_id)
      .single();

    if (activeError) throw activeError;

    assert.equal(
      activeMessage.status,
      "streaming"
    );

    assert.ok(
      Date.parse(
        activeMessage.generation_expires_at
      ) > Date.now()
    );

    console.log("PASS: Active lease assigned");

    const secondRequest = {
      userId,
      conversationId,
      requestId: randomUUID(),
      content: "Second test message",
      model: AI_CONFIG.model,
    };

    await assert.rejects(
      () => beginGeneration(secondRequest),
      (error) =>
        error.message.includes(
          "GENERATION_IN_PROGRESS"
        )
    );

    console.log(
      "PASS: Active generation protected"
    );

    // Simulate an expired generation without
    // waiting three minutes.

    const { error: expirationError } =
      await admin
        .from("messages")
        .update({
          generation_expires_at: new Date(
            Date.now() - 60000
          ).toISOString(),
        })
        .eq("id", first.assistant_message_id);

    if (expirationError) {
      throw expirationError;
    }

    const expiredFinish =
      await finishGeneration({
        userId,
        conversationId,
        assistantMessageId:
          first.assistant_message_id,
        content: "Late response",
        status: "completed",
      });

    assert.equal(expiredFinish, false);

    console.log(
      "PASS: Expired finalization rejected"
    );

    const second = await beginGeneration(
      secondRequest
    );

    assert.equal(second.duplicate, false);

    console.log(
      "PASS: Conversation successfully recovered"
    );

    const {
      data: abandonedMessage,
      error: abandonedError,
    } = await admin
      .from("messages")
      .select(
        "status, content, generation_expires_at"
      )
      .eq("id", first.assistant_message_id)
      .single();

    if (abandonedError) throw abandonedError;

    assert.equal(
      abandonedMessage.status,
      "failed"
    );

    assert.equal(
      abandonedMessage.generation_expires_at,
      null
    );

    console.log(
      "PASS: Abandoned generation marked failed"
    );

    const lateFinish =
      await finishGeneration({
        userId,
        conversationId,
        assistantMessageId:
          first.assistant_message_id,
        content: "Another late response",
        status: "completed",
      });

    assert.equal(lateFinish, false);

    console.log(
      "PASS: Recovered record cannot be overwritten"
    );

    const duplicate = await beginGeneration(
      firstRequest
    );

    assert.equal(duplicate.duplicate, true);

    assert.equal(
      duplicate.assistant_message_id,
      first.assistant_message_id
    );

    console.log(
      "PASS: Duplicate protection preserved"
    );

    const finished = await finishGeneration({
      userId,
      conversationId,
      assistantMessageId:
        second.assistant_message_id,
      content: "Successful response",
      status: "completed",
    });

    assert.equal(finished, true);

    const {
      data: completedMessage,
      error: completedError,
    } = await admin
      .from("messages")
      .select("status, generation_expires_at")
      .eq("id", second.assistant_message_id)
      .single();

    if (completedError) throw completedError;

    assert.equal(
      completedMessage.status,
      "completed"
    );

    assert.equal(
      completedMessage.generation_expires_at,
      null
    );

    console.log(
      "PASS: New generation finalized correctly"
    );

    console.log(
      "\nAll 9 expiration checks passed."
    );
  } finally {
    if (conversationId) {
      const { error } = await admin
        .from("conversations")
        .delete()
        .eq("id", conversationId)
        .eq("user_id", userId);

      if (error) {
        console.error(
          "Test cleanup failed:",
          error.code
        );

        process.exitCode = 1;
      } else {
        console.log("Test conversation removed");
      }
    }
  }
}

run().catch((error) => {
  console.error(
    "Expiration test failed:",
    error.code || error.name
  );

  process.exitCode = 1;
});
