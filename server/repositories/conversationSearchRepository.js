async function searchConversations(
  db,
  {
    query,
    limit,
    offset,
  }
) {
  const { data, error } = await db.rpc(
    "search_whip_conversations",
    {
      p_query: query,
      p_limit: limit + 1,
      p_offset: offset,
    }
  );

  if (error) {
    throw error;
  }

  if (!Array.isArray(data)) {
    throw new Error(
      "Invalid conversation search response."
    );
  }

  return {
    results: data.slice(0, limit),

    hasMore: data.length > limit,
  };
}

module.exports = {
  searchConversations,
};