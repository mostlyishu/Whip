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
import useConversationHistory from "../hooks/useConversationHistory";
import { fetchStoredMessages } from "../services/conversationSync";


function ChatPage() {
  const [messages, setMessages] = useState([]);
  const [conversationId, setConversationId] =
  useState(null);
  const [serverStatus, setServerStatus] = useState("Checking...");
  const [isLoading, setIsLoading] = useState(false);
  const [isStopping, setIsStopping] = useState(false);
  const isMobile = useMediaQuery("(max-width: 768px)");
  const abortControllerRef = useRef(null);
  const recoveryControllerRef = useRef(null);
  const isMountedRef = useRef(false);

  const [isRecovering, setIsRecovering] =
  useState(false);
  const [shortcutsOpen, setShortcutsOpen] =
  useState(false);
  const {
  conversations,
  isLoading: historyLoading,
  error: historyError,
  refreshHistory,
} = useConversationHistory();
const [openingConversationId, setOpeningConversationId] =
  useState(null);

const [conversationOpenError, setConversationOpenError] =
  useState(null);

const conversationLoadControllerRef = useRef(null);

const isOpeningConversation =
  openingConversationId !== null;
  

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
  isMountedRef.current = true;

  return () => {
    isMountedRef.current = false;

    abortControllerRef.current?.abort();
    recoveryControllerRef.current?.abort();
    conversationLoadControllerRef.current?.abort();

    abortControllerRef.current = null;
    recoveryControllerRef.current = null;
    conversationLoadControllerRef.current = null;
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
  let active = true;

  async function testServer() {
    try {
      const data = await checkServer();

      if (active) {
        setServerStatus(data.message);
      }
    } catch (error) {
      if (active) {
        setServerStatus("Server connection failed");

        console.error(
          "Health check failed:",
          error.name
        );
      }
    }
  }

  testServer();

  return () => {
    active = false;
  };
}, []);



async function synchronizeGeneration(
  conversationId,
  requestId
) {
  if (
    !isMountedRef.current ||
    recoveryControllerRef.current
  ) {
    return null;
  }

  const controller = new AbortController();

  recoveryControllerRef.current = controller;

  const isActive = () =>
    isMountedRef.current &&
    recoveryControllerRef.current === controller &&
    !controller.signal.aborted;

  setIsRecovering(true);

  try {
    const result = await recoverGeneration(
      conversationId,
      requestId,
      {
        signal: controller.signal,
      }
    );

    if (!isActive()) {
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
    if (isActive()) {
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

    if (isMountedRef.current) {
      setIsRecovering(false);
    }
  }
}
}

async function sendMessage(text) {
  const content = text.trim();

  if (
    !isMountedRef.current ||
    !content ||
    content.length > AI_CONFIG.maxMessageLength ||
    isLoading ||
    isRecovering ||
    isOpeningConversation ||
    abortControllerRef.current ||
    recoveryControllerRef.current ||
    conversationLoadControllerRef.current
  ) {
    return;
  }

  const controller = new AbortController();

  abortControllerRef.current = controller;

  const isActive = () =>
    isMountedRef.current &&
    abortControllerRef.current === controller;

  const requestId = crypto.randomUUID();

  let userMessageId = crypto.randomUUID();
  let assistantMessageId = crypto.randomUUID();

  let activeConversationId = conversationId;
  let generationRequested = false;
  let generationStarted = false;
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
      const conversation = await createConversation({
        signal: controller.signal,
      });

      if (!isActive()) return;

      activeConversationId = conversation.id;

      setConversationId(activeConversationId);
    }

    if (
      !isActive() ||
      controller.signal.aborted
    ) {
      return;
    }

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
          if (!isActive()) return;

          generationStarted = true;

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
          if (
            !isActive() ||
            controller.signal.aborted
          ) {
            return;
          }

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

    if (
      isActive() &&
      !controller.signal.aborted
    ) {
      console.error(
        "Persistent streaming error:",
        error.name,
        error.code || "UNKNOWN_ERROR"
      );
    }
  } finally {
    try {
      if (isActive()) {
        const wasStopped =
          finalStatus === "stopped" ||
          (
            !finalStatus &&
            controller.signal.aborted
          );

        const targetId = assistantMessageId;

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

        setMessages((current) =>
          current.map((message) =>
            message.id === targetId
              ? {
                  ...message,
                  isStreaming: false,
                  isStopped:
                    finalStatus === "stopped",
                  isFailed:
                    finalStatus === "failed",
                  isUnconfirmed: false,

                  ...(finalStatus
                    ? { status: finalStatus }
                    : {}),
                }
              : message
          )
        );

        let recovery = null;

        if (needsRecovery) {
          recovery = await synchronizeGeneration(
            activeConversationId,
            requestId
          );
        }

        if (isActive() && !recovery?.resolved) {
          setMessages((current) => {
            let next = current.filter(
              (message) =>
                message.id !== targetId ||
                message.content.length > 0 ||
                Boolean(finalStatus) ||
                Boolean(needsRecovery)
            );

            const requestRejected =
              !generationStarted &&
              [400, 401, 403, 404, 429].includes(
                streamError?.status
              );

            if (
              !generationRequested ||
              requestRejected
            ) {
              next = next.filter(
                (message) =>
                  message.requestId !== requestId
              );
            }

            if (needsRecovery) {
              return next.map((message) =>
                message.id === targetId
                  ? {
                      ...message,
                      isStreaming: false,
                      isStopped: false,
                      isFailed: false,
                      isUnconfirmed: true,
                    }
                  : message
              );
            }

            if (
              streamError &&
              !wasStopped &&
              !finalStatus
            ) {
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
      }
    } finally {
      if (
        abortControllerRef.current === controller
      ) {
        abortControllerRef.current = null;

        if (isMountedRef.current) {
          setIsLoading(false);
          setIsStopping(false);
          if (activeConversationId) {
            refreshHistory();
          }
        }
      }
    }
  }
}

function stopGeneration() {
  const controller = abortControllerRef.current;

  if (
    !controller ||
    controller.signal.aborted ||
    recoveryControllerRef.current
  ) {
    return;
  }

  setIsStopping(true);

  controller.abort();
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
async function openConversation(id) {
  if (
    !isMountedRef.current ||
    !id ||
    isLoading ||
    isRecovering ||
    abortControllerRef.current ||
    recoveryControllerRef.current
  ) {
    return;
  }

  conversationLoadControllerRef.current?.abort();

  const controller = new AbortController();

  conversationLoadControllerRef.current =
    controller;

  const isActive = () =>
    isMountedRef.current &&
    conversationLoadControllerRef.current ===
      controller &&
    !controller.signal.aborted;

  setOpeningConversationId(id);
  setConversationOpenError(null);
  setMobileSidebarOpen(false);

  try {
    const storedMessages =
      await fetchStoredMessages(id, {
        signal: controller.signal,
      });

    if (!isActive()) return;

    const restoredMessages = storedMessages.map(
      (message) =>
        message.status === "streaming"
          ? {
              ...message,
              isStreaming: false,
              isUnconfirmed: true,
            }
          : message
    );

    setMessages(restoredMessages);
    setConversationId(id);
  } catch (error) {
    if (!isActive()) return;

    console.error(
      "Conversation opening failed:",
      error.code || error.name
    );

    setConversationOpenError(
      error.status === 404
        ? "This conversation is no longer available."
        : "Unable to open this conversation. Please try again."
    );
  } finally {
    if (
      conversationLoadControllerRef.current ===
      controller
    ) {
      conversationLoadControllerRef.current =
        null;

      if (isMountedRef.current) {
        setOpeningConversationId(null);
      }
    }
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

  conversationLoadControllerRef.current?.abort();
  conversationLoadControllerRef.current = null;

  setOpeningConversationId(null);
  setConversationOpenError(null);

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
        conversations={conversations}
        activeConversationId={conversationId}
        historyLoading={historyLoading}
        historyError={historyError}
        onRefreshHistory={refreshHistory}
        onSelectConversation={openConversation}
        openingConversationId={openingConversationId}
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
        isStopping={isStopping}
        isRecovering={isRecovering}
        isMobile={isMobile}
        onToggleSidebar={toggleSidebar}
        key={conversationId || "new"}
        isOpeningConversation={isOpeningConversation}
        conversationOpenError={conversationOpenError}
      />
    </div>
    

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