import {
  useState,
  useEffect,
  useCallback,
} from "react";

import { getConversations } from "../services/api";

function useConversationHistory() {
  const [history, setHistory] = useState({
    conversations: [],
    isLoading: true,
    error: null,
  });

  const [revision, setRevision] = useState(0);

  const refreshHistory = useCallback(() => {
    setHistory((current) => ({
      ...current,
      isLoading: true,
      error: null,
    }));

    setRevision((current) => current + 1);
  }, []);

const applyConversationUpdate = useCallback(
  (updatedConversation) => {
    setHistory((current) => ({
      ...current,

      conversations: updatedConversation.is_archived
        ? current.conversations.filter(
            (conversation) =>
              conversation.id !==
              updatedConversation.id
          )
        : current.conversations.map(
            (conversation) =>
              conversation.id ===
              updatedConversation.id
                ? updatedConversation
                : conversation
          ),
    }));
  },
  []
);

  useEffect(() => {
    const controller = new AbortController();

    async function loadHistory() {
      try {
        const data = await getConversations({
          archived: false,
          limit: 50,
          offset: 0,
          signal: controller.signal,
        });

        if (
          data.success !== true ||
          !Array.isArray(data.conversations)
        ) {
          throw new Error(
            "Invalid conversation history."
          );
        }

        if (controller.signal.aborted) return;

        setHistory({
          conversations: data.conversations,
          isLoading: false,
          error: null,
        });
      } catch (error) {
        if (controller.signal.aborted) return;

        console.error(
          "History loading failed:",
          error.code || error.name
        );

        setHistory((current) => ({
          ...current,
          isLoading: false,
          error: "Unable to load recent chats.",
        }));
      }
    }

    loadHistory();

    return () => controller.abort();
  }, [revision]);

  const removeConversation = useCallback(
  (conversationId) => {
    setHistory((current) => ({
      ...current,

      conversations:
        current.conversations.filter(
          (conversation) =>
            conversation.id !== conversationId
        ),
    }));
  },
  []
);
  return {
  ...history,
  refreshHistory,
  applyConversationUpdate,
  removeConversation,
};
}

export default useConversationHistory;