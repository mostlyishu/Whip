const DAY_MS = 24 * 60 * 60 * 1000;

function getCalendarDay(date) {
  return Date.UTC(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  ) / DAY_MS;
}

function getTimestamp(conversation) {
  for (const value of [
    conversation.updated_at,
    conversation.created_at,
  ]) {
    if (typeof value !== "string") continue;

    const timestamp = Date.parse(value);

    if (Number.isFinite(timestamp)) {
      return timestamp;
    }
  }

  return null;
}

export function groupConversations(
  conversations,
  now = new Date()
) {
  const groups = {
    pinned: [],
    today: [],
    yesterday: [],
    recent: [],
    older: [],
  };

  const today = getCalendarDay(now);

  const sorted = conversations
    .map((conversation) => ({
      conversation,
      timestamp: getTimestamp(conversation),
    }))
    .sort((a, b) => {
      const first = a.timestamp ?? -Infinity;
      const second = b.timestamp ?? -Infinity;

      if (first === second) return 0;

      return first < second ? 1 : -1;
    });

  for (const { conversation, timestamp } of sorted) {
    if (conversation.is_pinned === true) {
      groups.pinned.push(conversation);
      continue;
    }

    if (timestamp === null) {
      groups.older.push(conversation);
      continue;
    }

    const conversationDay = getCalendarDay(
      new Date(timestamp)
    );

    const daysAgo = today - conversationDay;

    if (daysAgo <= 0) {
      groups.today.push(conversation);
    } else if (daysAgo === 1) {
      groups.yesterday.push(conversation);
    } else if (daysAgo <= 7) {
      groups.recent.push(conversation);
    } else {
      groups.older.push(conversation);
    }
  }

  return [
    {
      id: "pinned",
      label: "Pinned",
      conversations: groups.pinned,
    },
    {
      id: "today",
      label: "Today",
      conversations: groups.today,
    },
    {
      id: "yesterday",
      label: "Yesterday",
      conversations: groups.yesterday,
    },
    {
      id: "recent",
      label: "Previous 7 days",
      conversations: groups.recent,
    },
    {
      id: "older",
      label: "Older",
      conversations: groups.older,
    },
  ].filter(
    (group) => group.conversations.length > 0
  );
}