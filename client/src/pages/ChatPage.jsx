import { useEffect, useState, useRef } from "react";
import "../App.css";
import Sidebar from "../components/Sidebar";
import ChatArea from "../components/ChatArea";
import KeyboardShortcuts from "../components/KeyboardShortcuts";
import {
  checkServer,
  createConversation,
  streamPersistentMessage,
} from "../services/api";
import useMediaQuery from "../hooks/useMediaQuery";
import useKeyboardShortcuts from "../hooks/useKeyboardShortcuts";
import { AI_CONFIG } from "../config/ai";
import { getApiErrorMessage } from "../utils/apiErrors";
import { recoverGeneration } from "../services/generationRecovery";
import { reconcileMessages } from "../utils/reconcileMessages";


function ChatPage() {
  const [messages, setMessages] = useState([]);
  const [conversationId, setConversationId] =
  useState(null);
  const [serverStatus, setServerStatus] = useState("Checking...");
  const [isLoading, setIsLoading] = useState(false);
  const isMobile = useMediaQuery("(max-width: 768px)");
  const abortControllerRef = useRef(null);
  const recoveryControllerRef = useRef(null);

  const [isRecovering, setIsRecovering] =
  useState(false);
  const [shortcutsOpen, setShortcutsOpen] =
  useState(false);
  

const [sidebarCollapsed, setSidebarCollapsed] =
  useState(() => {
    try {
      return localStorage.getItem(
        "whip-sidebar-collapsed"
      ) === "true";
    } catch {
      return false;
    }
  });

const [mobileSidebarOpen, setMobileSidebarOpen] =
  useState(false);

  useEffect(() => {
  return () => {
    abortControllerRef.current?.abort();
    recoveryControllerRef.current?.abort();
  };
}, []);
   

  useEffect(() => {
  try {
    localStorage.setItem(
      "whip-sidebar-collapsed",
      String(sidebarCollapsed)
    );
  } catch (error) {
    console.error("Preference save failed:", error);
  }
}, [sidebarCollapsed]);


  useEffect(() => {
    async function testServer() {
      try {
        const data = await checkServer();
        setServerStatus(data.message);
      } catch (error) {
        setServerStatus("Server connection failed");
        console.error(error);
      }
    }

    testServer();
  }, []);


async function synchronizeGeneration(
  conversationId,
  requestId
) {
  const controller = new AbortController();

  recoveryControllerRef.current = controller;

  setIsRecovering(true);

  try {
    const result = await recoverGeneration(
      conversationId,
      requestId,
      {
        signal: controller.signal,
      }
    );

    if (controller.signal.aborted) {
      return null;
    }

    if (result.resolved && result.messages) {
      setMessages((current) =>
        reconcileMessages(
          current,
          result.messages
        )
      );
    }

    return result;
  } catch (error) {
    if (!controller.signal.aborted) {
      console.error(
        "Conversation recovery failed:",
        error.name,
        error.code || "UNKNOWN_ERROR"
      );
    }

    return null;
  } finally {
    if (
      recoveryControllerRef.current === controller
    ) {
      recoveryControllerRef.current = null;

      if (!controller.signal.aborted) {
        setIsRecovering(false);
      }
    }
  }
}


async function sendMessage(text) {
  const content = text.trim();

  if (
    !content ||
    content.length > AI_CONFIG.maxMessageLength ||
    isLoading ||
    isRecovering ||
    abortControllerRef.current ||
    recoveryControllerRef.current
  ) {
    return;
  }

  const controller = new AbortController();

  abortControllerRef.current = controller;

  const requestId = crypto.randomUUID();

  let userMessageId = crypto.randomUUID();
  let assistantMessageId = crypto.randomUUID();

  let activeConversationId = conversationId;
  let generationRequested = false;
  let finalStatus = null;
  let streamError = null;

  const userMessage = {
    id: userMessageId,
    role: "user",
    content,
    requestId,
  };

  const assistantMessage = {
    id: assistantMessageId,
    role: "assistant",
    content: "",
    requestId,
    isStreaming: true,
    isStopped: false,
    isFailed: false,
  };

  setMessages((current) => [
    ...current,
    userMessage,
    assistantMessage,
  ]);

  setIsLoading(true);

  try {
    if (!activeConversationId) {
      const conversation = await createConversation();

      activeConversationId = conversation.id;

      if (controller.signal.aborted) return;

      setConversationId(activeConversationId);
    }

    if (controller.signal.aborted) return;

    generationRequested = true;

    const result = await streamPersistentMessage(
      activeConversationId,
      {
        requestId,
        message: content,
      },
      {
        signal: controller.signal,

        onStart: (event) => {
          const temporaryUserId = userMessageId;
          const temporaryAssistantId =
            assistantMessageId;

          userMessageId = event.userMessageId;
          assistantMessageId =
            event.assistantMessageId;

          setMessages((current) =>
            current.map((message) => {
              if (message.id === temporaryUserId) {
                return {
                  ...message,
                  id: event.userMessageId,
                };
              }

              if (
                message.id === temporaryAssistantId
              ) {
                return {
                  ...message,
                  id: event.assistantMessageId,
                };
              }

              return message;
            })
          );
        },

        onDelta: (delta) => {
          if (controller.signal.aborted) return;

          const targetId = assistantMessageId;

          setMessages((current) =>
            current.map((message) =>
              message.id === targetId
                ? {
                    ...message,
                    content: message.content + delta,
                  }
                : message
            )
          );
        },
      }
    );

    finalStatus = result.status;
  } catch (error) {
    streamError = error;

    if (!controller.signal.aborted) {
      console.error(
        "Persistent streaming error:",
        error.name,
        error.code || "UNKNOWN_ERROR"
      );
    }
  } finally {
    const wasStopped = controller.signal.aborted;
    const targetId = assistantMessageId;

    setMessages((current) =>
      current.map((message) =>
        message.id === targetId
          ? {
              ...message,
              isStreaming: false,
              isStopped: wasStopped,
              isFailed: Boolean(
                streamError && !wasStopped
              ),
            }
          : message
      )
    );

    try {
      let recovery = null;

      const needsRecovery =
        generationRequested &&
        activeConversationId &&
        !finalStatus &&
        (
          wasStopped ||
          !streamError?.status ||
          streamError.status >= 500 ||
          streamError.status === 409
        );

      if (needsRecovery) {
        recovery = await synchronizeGeneration(
          activeConversationId,
          requestId
        );
      }

      if (recovery?.resolved) {
        if (recovery.state.status === "failed") {
          setMessages((current) => [
            ...current,
            {
              id: crypto.randomUUID(),
              role: "assistant",
              type: "error",
              content:
                "Whip couldn't complete the response.",
            },
          ]);
        }
      } else {
        setMessages((current) => {
          let next = current.filter(
            (message) =>
              message.id !== targetId ||
              message.content.length > 0
          );

          if (!generationRequested && wasStopped) {
            next = next.filter(
              (message) =>
                message.requestId !== requestId
            );
          }

          if (needsRecovery) {
            return [
              ...next,
              {
                id: crypto.randomUUID(),
                role: "assistant",
                type: "error",
                content:
                  "The response was interrupted. Whip couldn't confirm its saved status yet.",
              },
            ];
          }

          if (streamError && !wasStopped) {
            return [
              ...next,
              {
                id: crypto.randomUUID(),
                role: "assistant",
                type: "error",
                content:
                  getApiErrorMessage(streamError),
              },
            ];
          }

          return next;
        });
      }
    } finally {
      abortControllerRef.current = null;
      setIsLoading(false);
    }
  }
}



function stopGeneration() {
  abortControllerRef.current?.abort();
}
function openShortcuts() {
  setMobileSidebarOpen(false);
  setShortcutsOpen(true);
}

function closeShortcuts() {
  setShortcutsOpen(false);
}

function toggleShortcuts() {
  if (shortcutsOpen) {
    closeShortcuts();
  } else {
    openShortcuts();
  }
}
function handleEscape() {
  if (shortcutsOpen) {
    closeShortcuts();
    return;
  }

  if (isMobile && mobileSidebarOpen) {
    setMobileSidebarOpen(false);
    return;
  }

  if (isLoading) {
    stopGeneration();
  }
}

function startNewChat() {
  if (
    isLoading ||
    isRecovering ||
    abortControllerRef.current ||
    recoveryControllerRef.current
  ) {
    return;
  }

  setConversationId(null);
  setMessages([]);
  setMobileSidebarOpen(false);
}

function toggleSidebar() {
  if (isMobile) {
    setMobileSidebarOpen((current) => !current);
  } else {
    setSidebarCollapsed((current) => !current);
  }
}

useKeyboardShortcuts({
  onNewChat: startNewChat,

  onToggleSidebar: toggleSidebar,

  onFocusComposer: () => {
    if (isMobile && mobileSidebarOpen) return;

    document
      .querySelector(".composer textarea")
      ?.focus();
  },

  onToggleShortcuts: toggleShortcuts,

  onEscape: handleEscape,

  shortcutsOpen,

  mobileSidebarOpen:
    isMobile && mobileSidebarOpen,
});

return (
  <div className="app">
    {isMobile && mobileSidebarOpen && (
      <button
        className="sidebar-overlay"
        aria-label="Close navigation"
        onClick={() => setMobileSidebarOpen(false)}
      />
    )}

    {(!isMobile || mobileSidebarOpen) && (
      <Sidebar
        onNewChat={startNewChat}
        collapsed={!isMobile && sidebarCollapsed}
        isMobile={isMobile}
        onToggle={toggleSidebar}
        isLoading={isLoading}
        onOpenShortcuts={openShortcuts}
      />
    )}

    <div
      className="main-panel"
      inert={isMobile && mobileSidebarOpen}
    >
      <ChatArea
        messages={messages}
        onSendMessage={sendMessage}
        onStopGeneration={stopGeneration}
        isLoading={isLoading}
        isMobile={isMobile}
        onToggleSidebar={toggleSidebar}
      />
    </div>
    {isRecovering && (
  <div
    className="conversation-sync-status"
    role="status"
    aria-live="polite"
  >
    <span
      className="conversation-sync-spinner"
      aria-hidden="true"
    />

    Synchronizing conversation...
  </div>
)}

    <div className="server-status">
      {serverStatus}
    </div>

    {shortcutsOpen && (
      <KeyboardShortcuts
        onClose={closeShortcuts}
      />
    )}
  </div>
);
}

export default ChatPage;