import {
  useEffect,
  useState,
  useRef,
} from "react";

import { useSearchParams } from "react-router-dom";

import "../App.css";
import "../styles/glass.css";
import "../styles/welcome-atmosphere.css";

import Sidebar from "../components/Sidebar";
import ChatArea from "../components/ChatArea";
import KeyboardShortcuts from "../components/KeyboardShortcuts";
import RenameConversationDialog from "../components/RenameConversationDialog";

import {
  checkServer,
  createConversation,
  streamPersistentMessage,
  updateConversation,
  deleteConversation,
} from "../services/api";

import { fetchStoredMessages } from "../services/conversationSync";
import { recoverGeneration } from "../services/generationRecovery";

import useMediaQuery from "../hooks/useMediaQuery";
import useKeyboardShortcuts from "../hooks/useKeyboardShortcuts";
import useConversationHistory from "../hooks/useConversationHistory";

import { AI_CONFIG } from "../config/ai";
import { getApiErrorMessage } from "../utils/apiErrors";
import { reconcileMessages } from "../utils/reconcileMessages";
import { createConversationTitle } from "../utils/conversationTitle";
import ConversationSearch from "../components/ConversationSearch";
import ArchivedConversationsDialog from "../components/ArchivedConversationsDialog";
import DeleteConversationDialog from "../components/DeleteConversationDialog";

function ChatPage() {
  // Conversation navigation

  const [searchParams, setSearchParams] =
    useSearchParams();

  const requestedConversationId =
    searchParams.get("chat") || null;

  // Chat states

  const [messages, setMessages] = useState([]);

  const [conversationId, setConversationId] =
    useState(null);

  const [serverStatus, setServerStatus] =
    useState("Checking...");

  const [isLoading, setIsLoading] =
    useState(false);

  const [isStopping, setIsStopping] =
    useState(false);

  const [isRecovering, setIsRecovering] =
    useState(false);

  const [conversationOpenError, setConversationOpenError] =
    useState(null);

  const [shortcutsOpen, setShortcutsOpen] =
    useState(false);

  const [renamingConversation, setRenamingConversation] =
  useState(null);

  // Derived conversation loading state

  const isOpeningConversation =
    requestedConversationId !== conversationId &&
    !isLoading &&
    !isRecovering;

  const openingConversationId =
    isOpeningConversation
      ? requestedConversationId
      : null;

  // Conversation history

const {
  conversations,
  isLoading: historyLoading,
  error: historyError,
  refreshHistory,
  applyConversationUpdate,
  removeConversation,
} = useConversationHistory();

  // Controllers

  const abortControllerRef = useRef(null);

  const recoveryControllerRef = useRef(null);

  const conversationLoadControllerRef =
    useRef(null);

  const isMountedRef = useRef(false);

  // Responsive layout

  const isMobile =
    useMediaQuery("(max-width: 768px)");

  const [sidebarCollapsed, setSidebarCollapsed] =
    useState(() => {
      try {
        return (
          localStorage.getItem(
            "whip-sidebar-collapsed"
          ) === "true"
        );
      } catch {
        return false;
      }
    });

  const [mobileSidebarOpen, setMobileSidebarOpen] =
    useState(false);

  const [searchOpen, setSearchOpen] =
    useState(false);

    const [
  pinningConversationId,
  setPinningConversationId,
] = useState(null);

const [pinError, setPinError] =
  useState(null);

const pinRequestRef = useRef(false);

const [archivesOpen, setArchivesOpen] =
  useState(false);

const [
  archivingConversationId,
  setArchivingConversationId,
] = useState(null);

const [archiveError, setArchiveError] =
  useState(null);

const archiveRequestRef = useRef(false);
const [
  deletingConversation,
  setDeletingConversation,
] = useState(null);

const [archiveRevision, setArchiveRevision] =
  useState(0);

  // Component lifecycle

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;

      abortControllerRef.current?.abort();

      recoveryControllerRef.current?.abort();

      conversationLoadControllerRef.current?.abort();

      abortControllerRef.current = null;

      recoveryControllerRef.current = null;

      conversationLoadControllerRef.current =
        null;
    };
  }, []);

  // Sidebar preferences

  useEffect(() => {
    try {
      localStorage.setItem(
        "whip-sidebar-collapsed",
        String(sidebarCollapsed)
      );
    } catch (error) {
      console.error(
        "Preference save failed:",
        error
      );
    }
  }, [sidebarCollapsed]);

  // Backend health check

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
          setServerStatus(
            "Server connection failed"
          );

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

  // Synchronize conversations with the URL

  useEffect(() => {
    if (
      isLoading ||
      isRecovering ||
      abortControllerRef.current ||
      recoveryControllerRef.current ||
      requestedConversationId === conversationId
    ) {
      return;
    }

    const controller = new AbortController();

    conversationLoadControllerRef.current =
      controller;

    const isActive = () =>
      isMountedRef.current &&
      conversationLoadControllerRef.current ===
        controller &&
      !controller.signal.aborted &&
      (new URLSearchParams(
        window.location.search
      ).get("chat") || null) ===
        requestedConversationId;

    async function synchronizeRoute() {
      try {
        const storedMessages = await (
          requestedConversationId
            ? fetchStoredMessages(
                requestedConversationId,
                {
                  signal: controller.signal,
                }
              )
            : Promise.resolve([])
        );

        if (!isActive()) return;

        const restoredMessages =
          storedMessages.map((message) =>
            message.status === "streaming"
              ? {
                  ...message,
                  isStreaming: false,
                  isUnconfirmed: true,
                }
              : message
          );

        setMessages(restoredMessages);

        setConversationId(
          requestedConversationId
        );

        setConversationOpenError(null);
      } catch (error) {
        if (!isActive()) return;

        console.error(
          "Conversation navigation failed:",
          error.code || error.name
        );

        setConversationOpenError(
          error.status === 404
            ? "This conversation is no longer available."
            : "Unable to open this conversation. Please try again."
        );

        // Restore the previously loaded URL

        setSearchParams(
          (previous) => {
            const next =
              new URLSearchParams(previous);

            if (conversationId) {
              next.set("chat", conversationId);
            } else {
              next.delete("chat");
            }

            return next;
          },
          { replace: true }
        );
      } finally {
        if (
          conversationLoadControllerRef.current ===
          controller
        ) {
          conversationLoadControllerRef.current =
            null;
        }
      }
    }

    synchronizeRoute();

    return () => {
      controller.abort();

      if (
        conversationLoadControllerRef.current ===
        controller
      ) {
        conversationLoadControllerRef.current =
          null;
      }
    };
  }, [
    requestedConversationId,
    conversationId,
    isLoading,
    isRecovering,
    setSearchParams,
  ]);

  // Generation recovery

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
      recoveryControllerRef.current ===
        controller &&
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
        recoveryControllerRef.current ===
        controller
      ) {
        recoveryControllerRef.current = null;

        if (isMountedRef.current) {
          setIsRecovering(false);
        }
      }
    }
  }

  // Send a persistent AI message

  async function sendMessage(text) {
    const content = text.trim();

    if (
      !isMountedRef.current ||
      !content ||
      content.length >
        AI_CONFIG.maxMessageLength ||
      requestedConversationId !==
        conversationId ||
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

    let assistantMessageId =
      crypto.randomUUID();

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
      isUnconfirmed: false,
    };

    setMessages((current) => [
      ...current,
      userMessage,
      assistantMessage,
    ]);

    setIsLoading(true);

    try {
      // Create the conversation when needed

      if (!activeConversationId) {
        const conversation =
          await createConversation({
            title: createConversationTitle(content),
            signal: controller.signal,
          });

        if (!isActive()) return;

        activeConversationId = conversation.id;

        setConversationId(
          activeConversationId
        );

        // Update the conversation URL

        const currentParams =
          new URLSearchParams(
            window.location.search
          );

        if (!currentParams.get("chat")) {
          currentParams.set(
            "chat",
            activeConversationId
          );

          setSearchParams(
            currentParams,
            { replace: true }
          );
        }
      }

      if (
        !isActive() ||
        controller.signal.aborted
      ) {
        return;
      }

      generationRequested = true;

      // Stream and persist the AI response

      const result =
        await streamPersistentMessage(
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

              const temporaryUserId =
                userMessageId;

              const temporaryAssistantId =
                assistantMessageId;

              userMessageId =
                event.userMessageId;

              assistantMessageId =
                event.assistantMessageId;

              setMessages((current) =>
                current.map((message) => {
                  if (
                    message.id ===
                    temporaryUserId
                  ) {
                    return {
                      ...message,
                      id: event.userMessageId,
                    };
                  }

                  if (
                    message.id ===
                    temporaryAssistantId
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

              const targetId =
                assistantMessageId;

              setMessages((current) =>
                current.map((message) =>
                  message.id === targetId
                    ? {
                        ...message,
                        content:
                          message.content + delta,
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
            recovery =
              await synchronizeGeneration(
                activeConversationId,
                requestId
              );
          }

          if (
            isActive() &&
            !recovery?.resolved
          ) {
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
                    message.requestId !==
                    requestId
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
                      getApiErrorMessage(
                        streamError
                      ),
                  },
                ];
              }

              return next;
            });
          }
        }
      } finally {
        if (
          abortControllerRef.current ===
          controller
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

  // Stop AI generation

  function stopGeneration() {
    const controller =
      abortControllerRef.current;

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

  // Open a saved conversation

  function openConversation(id) {
    if (
      !id ||
      isLoading ||
      isRecovering ||
      abortControllerRef.current ||
      recoveryControllerRef.current
    ) {
      return;
    }

    setConversationOpenError(null);

    setMobileSidebarOpen(false);

    if (id === requestedConversationId) {
      return;
    }

    setSearchParams((previous) => {
      const next =
        new URLSearchParams(previous);

      next.set("chat", id);

      return next;
    });
  }

  // Start a new conversation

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

    conversationLoadControllerRef.current =
      null;

    setConversationOpenError(null);

    setConversationId(null);

    setMessages([]);

    setMobileSidebarOpen(false);

    if (requestedConversationId) {
      setSearchParams((previous) => {
        const next =
          new URLSearchParams(previous);

        next.delete("chat");

        return next;
      });
    }
  }

  function openSearch() {
  if (
    isLoading ||
    isRecovering ||
    abortControllerRef.current ||
    recoveryControllerRef.current
  ) {
    return;
  }

  setMobileSidebarOpen(false);
  setShortcutsOpen(false);
  setSearchOpen(true);
}

function closeSearch() {
  setSearchOpen(false);
}

function toggleSearch() {
  if (searchOpen) {
    closeSearch();
  } else {
    openSearch();
  }
}

function openRenameConversation(conversation) {
  if (
    isLoading ||
    isRecovering ||
    abortControllerRef.current ||
    recoveryControllerRef.current
  ) {
    return;
  }

  setMobileSidebarOpen(false);
  setSearchOpen(false);
  setShortcutsOpen(false);

  setRenamingConversation(conversation);
}

function closeRenameConversation() {
  setRenamingConversation(null);
}

async function renameConversation(
  conversationId,
  title
) {
  const updatedConversation =
    await updateConversation(
      conversationId,
      { title },
      {
        signal: AbortSignal.timeout(15000),
      }
    );

  applyConversationUpdate(updatedConversation);

  refreshHistory();
}

async function toggleConversationPin(conversation) {
  if (
    isLoading ||
    isRecovering ||
    abortControllerRef.current ||
    recoveryControllerRef.current ||
    archiveRequestRef.current ||
    pinRequestRef.current
  ) {
    return;
  }

  pinRequestRef.current = true;

  setPinningConversationId(conversation.id);
  setPinError(null);

  try {
    const updatedConversation =
      await updateConversation(
        conversation.id,
        {
          is_pinned: !conversation.is_pinned,
        },
        {
          signal: AbortSignal.timeout(15000),
        }
      );

    applyConversationUpdate(
      updatedConversation
    );

    refreshHistory();
  } catch (error) {
    console.error(
      "Conversation pin update failed:",
      error.code || error.name
    );

    setPinError(
      "Unable to confirm the pin change. Refresh history and try again."
    );
  } finally {
    pinRequestRef.current = false;

    setPinningConversationId(null);
  }
}
async function archiveConversation(conversation) {
  if (
    isLoading ||
    isRecovering ||
    abortControllerRef.current ||
    recoveryControllerRef.current ||
    pinRequestRef.current ||
    archiveRequestRef.current
  ) {
    return;
  }

  archiveRequestRef.current = true;

  setArchivingConversationId(
    conversation.id
  );

  setArchiveError(null);

  try {
    const updatedConversation =
      await updateConversation(
        conversation.id,
        {
          is_archived: true,
        },
        {
          signal: AbortSignal.timeout(15000),
        }
      );

    applyConversationUpdate(
      updatedConversation
    );

    refreshHistory();
  } catch (error) {
    console.error(
      "Conversation archive failed:",
      error.code || error.name
    );

    setArchiveError(
      "Unable to confirm the archive change. Refresh history and try again."
    );
  } finally {
    archiveRequestRef.current = false;

    setArchivingConversationId(null);
  }
}
async function restoreConversation(conversationId) {
  await updateConversation(
    conversationId,
    {
      is_archived: false,
    },
    {
      signal: AbortSignal.timeout(15000),
    }
  );

  refreshHistory();
}
function openArchives() {
  if (
    isLoading ||
    isRecovering ||
    abortControllerRef.current ||
    recoveryControllerRef.current ||
    pinRequestRef.current ||
    archiveRequestRef.current
  ) {
    return;
  }

  setMobileSidebarOpen(false);
  setSearchOpen(false);
  setShortcutsOpen(false);

  setArchivesOpen(true);
}

function closeArchives() {
  setArchivesOpen(false);
}

function openDeleteConversation(conversation) {
  if (
    isLoading ||
    isRecovering ||
    isOpeningConversation ||
    abortControllerRef.current ||
    recoveryControllerRef.current ||
    pinRequestRef.current ||
    archiveRequestRef.current
  ) {
    return;
  }

  setMobileSidebarOpen(false);
  setSearchOpen(false);
  setShortcutsOpen(false);

  setDeletingConversation(conversation);
}

function closeDeleteConversation() {
  setDeletingConversation(null);
}
async function deleteSavedConversation(
  conversationId
) {
  if (
    abortControllerRef.current ||
    recoveryControllerRef.current ||
    pinRequestRef.current ||
    archiveRequestRef.current
  ) {
    throw new Error(
      "Another conversation action is in progress."
    );
  }

  await deleteConversation(
    conversationId,
    {
      signal: AbortSignal.timeout(15000),
    }
  );

  removeConversation(conversationId);

  // Check the current URL, not an older
  // captured conversation ID.

  const currentParams =
    new URLSearchParams(
      window.location.search
    );

  if (
    currentParams.get("chat") ===
    conversationId
  ) {
    conversationLoadControllerRef.current?.abort();

    conversationLoadControllerRef.current = null;

    setMessages([]);
    setConversationId(null);
    setConversationOpenError(null);

    currentParams.delete("chat");

    setSearchParams(
      currentParams,
      { replace: true }
    );
  }

  setDeletingConversation(null);

  if (archivesOpen) {
    setArchiveRevision(
      (current) => current + 1
    );
  }

  refreshHistory();
}
  // Keyboard shortcuts modal

  function openShortcuts() {
  setMobileSidebarOpen(false);
  setSearchOpen(false);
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

  // Escape key handling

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

  // Sidebar visibility

  function toggleSidebar() {
    if (isMobile) {
      setMobileSidebarOpen(
        (current) => !current
      );
    } else {
      setSidebarCollapsed(
        (current) => !current
      );
    }
  }

  useKeyboardShortcuts({
    onNewChat: startNewChat,

    onToggleSidebar: toggleSidebar,
    onToggleSearch: toggleSearch,
    deleteOpen: Boolean(deletingConversation),

    searchOpen,

    onFocusComposer: () => {
      if (isMobile && mobileSidebarOpen) {
        return;
      }

      document
        .querySelector(".composer textarea")
        ?.focus();
    },

    onToggleShortcuts: toggleShortcuts,

    onEscape: handleEscape,

    shortcutsOpen,

    archivesOpen,

    mobileSidebarOpen:
      isMobile && mobileSidebarOpen,
  });

  return (
    <div
  className={`app whip-glass-app ${
    messages.length === 0
      ? "whip-welcome-mode"
      : ""
  }`}
>
      {/* Mobile navigation overlay */}

      {isMobile && mobileSidebarOpen && (
        <button
          className="sidebar-overlay"
          aria-label="Close navigation"
          onClick={() =>
            setMobileSidebarOpen(false)
          }
        />
      )}

      {/* Sidebar and conversation history */}

      {(!isMobile || mobileSidebarOpen) && (
        <Sidebar
          onNewChat={startNewChat}
          collapsed={
            !isMobile && sidebarCollapsed
          }
          isMobile={isMobile}
          onToggle={toggleSidebar}
          isLoading={isLoading}
          onOpenShortcuts={openShortcuts}
          conversations={conversations}
          activeConversationId={
            conversationId
          }
          historyLoading={historyLoading}
          historyError={historyError}
          onRefreshHistory={refreshHistory}
          onSelectConversation={
            openConversation
          }
          openingConversationId={
            openingConversationId
          }
          onOpenSearch={openSearch}
          onRenameConversation={openRenameConversation}
          onTogglePin={toggleConversationPin}
          pinningConversationId={pinningConversationId}
          pinError={pinError}
          onDismissPinError={() => setPinError(null)}
          onArchiveConversation={archiveConversation}
          archivingConversationId={archivingConversationId}
          archiveError={archiveError}
          onDismissArchiveError={() => setArchiveError(null)}
          onOpenArchives={openArchives}
          onDeleteConversation={openDeleteConversation}
        />
      )}

      {/* Main chat workspace */}

      <div
        className="main-panel"
        inert={
          isMobile && mobileSidebarOpen
        }
      >
        <ChatArea
          key={conversationId || "new"}
          messages={messages}
          onSendMessage={sendMessage}
          onStopGeneration={stopGeneration}
          isLoading={isLoading}
          isStopping={isStopping}
          isRecovering={isRecovering}
          isOpeningConversation={
            isOpeningConversation
          }
          conversationOpenError={
            conversationOpenError
          }
          isMobile={isMobile}
          onToggleSidebar={toggleSidebar}
        />
      </div>

      {/* Backend connection status */}

      <div className="server-status">
        {serverStatus}
      </div>

      {searchOpen && (
        <ConversationSearch
          conversations={conversations}
          activeConversationId={conversationId}
          historyLoading={historyLoading}
          historyError={historyError}
          onRefreshHistory={refreshHistory}
          onSelectConversation={openConversation}
          onClose={closeSearch}
        />
      )}

      {renamingConversation && (
        <RenameConversationDialog
          key={renamingConversation.id}
          conversation={renamingConversation}
          onSave={renameConversation}
          onClose={closeRenameConversation}
        />
      )}

      {/* Keyboard shortcuts dialog */}

      {shortcutsOpen && (
        <KeyboardShortcuts
          onClose={closeShortcuts}
        />
      )}

      {archivesOpen && (
        <ArchivedConversationsDialog
          key={archiveRevision}
          onRestore={restoreConversation}
          onDelete={openDeleteConversation}
          onClose={closeArchives}
        />
      )}

      {deletingConversation && (
        <DeleteConversationDialog
          key={deletingConversation.id}
          conversation={deletingConversation}
          onConfirm={deleteSavedConversation}
          onClose={closeDeleteConversation}
        />
      )}

    </div>
  );
}

export default ChatPage;