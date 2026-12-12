
const CONVERSATION_FIELDS = [
  "id",
  "user_id",
  "title",
  "model",
  "is_pinned",
  "is_archived",
  "created_at",
  "updated_at",
].join(",");

async function createConversation(
  db,
  userId,
  { title, model }
) {
  const { data, error } = await db
    .from("conversations")
    .insert({
      user_id: userId,
      title,
      model,
    })
    .select(CONVERSATION_FIELDS)
    .single();

  if (error) throw error;

  return data;
}

async function listConversations(
  db,
  userId,
  { archived = false, limit = 50, offset = 0 } = {}
) {
  const { data, error } = await db
    .from("conversations")
    .select(CONVERSATION_FIELDS)
    .eq("user_id", userId)
    .eq("is_archived", archived)
    .order("is_pinned", { ascending: false })
    .order("updated_at", { ascending: false })
    .order("id", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) throw error;

  return data;
}

async function getConversation(db, userId, id) {
  const { data, error } = await db
    .from("conversations")
    .select(CONVERSATION_FIELDS)
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw error;

  return data;
}

async function updateConversation(
  db,
  userId,
  id,
  updates
) {
  const { data, error } = await db
    .from("conversations")
    .update(updates)
    .eq("id", id)
    .eq("user_id", userId)
    .select(CONVERSATION_FIELDS)
    .maybeSingle();

  if (error) throw error;

  return data;
}

async function deleteConversation(db, userId, id) {
  const { data, error } = await db
    .from("conversations")
    .delete()
    .eq("id", id)
    .eq("user_id", userId)
    .select("id")
    .maybeSingle();

  if (error) throw error;

  return data;
}

module.exports = {
  createConversation,
  listConversations,
  getConversation,
  updateConversation,
  deleteConversation,
};
