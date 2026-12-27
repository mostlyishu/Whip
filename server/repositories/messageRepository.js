
const supabaseAdmin = require("../lib/supabaseAdmin");

const MESSAGE_FIELDS = [
  "id",
  "conversation_id",
  "request_id",
  "role",
  "content",
  "status",
  "model",
  "position",
  "created_at",
  "updated_at",
].join(",");
const AI_CONFIG = require("../config/ai");

async function listMessages(
  db,
  conversationId,
  { limit = 100, offset = 0 } = {}
) {
  const { data, error } = await db
    .from("messages")
    .select(MESSAGE_FIELDS)
    .eq("conversation_id", conversationId)
    .order("position", { ascending: true })
    .range(offset, offset + limit - 1);

  if (error) throw error;

  return data;
}

async function beginGeneration({
  userId,
  conversationId,
  requestId,
  content,
  model,
}) {
  const { data, error } = await supabaseAdmin.rpc(
    "begin_generation",
    {
      p_user_id: userId,
      p_conversation_id: conversationId,
      p_request_id: requestId,
      p_content: content,
      p_model: model,
    }
  );

  if (error) throw error;

  return data;
}

async function finishGeneration({
  userId,
  conversationId,
  assistantMessageId,
  content,
  status,
}) {
  const { data, error } = await supabaseAdmin.rpc(
    "finish_generation",
    {
      p_user_id: userId,
      p_conversation_id: conversationId,
      p_assistant_message_id: assistantMessageId,
      p_content: content,
      p_status: status,
    }
  );

  if (error) throw error;

  return data;
}

async function getRecentContext(db, conversationId) {
  const { data, error } = await db
    .from("messages")
    .select("role,content,status,position")
    .eq("conversation_id", conversationId)
    .eq("status", "completed")
    .order("position", { ascending: false })
    .limit(AI_CONFIG.maxHistoryMessages);

  if (error) throw error;

  return data;
}
async function getGenerationStatus(
  db,
  conversationId,
  requestId
) {
  const { data, error } = await db
    .from("messages")
    .select("status")
    .eq("conversation_id", conversationId)
    .eq("request_id", requestId)
    .eq("role", "assistant")
    .maybeSingle();

  if (error) throw error;

  return data?.status || "missing";
}
 module.exports = {
  listMessages,
  beginGeneration,
  finishGeneration,
  getRecentContext,
  getGenerationStatus,
};