import { useEffect, useState, useRef } from "react";
import "../App.css";
import Sidebar from "../components/Sidebar";
import ChatArea from "../components/ChatArea";
import KeyboardShortcuts from "../components/KeyboardShortcuts";
import {
  checkServer,
  streamChatMessage,
} from "../services/api";
import useMediaQuery from "../hooks/useMediaQuery";
import useKeyboardShortcuts from "../hooks/useKeyboardShortcuts";
import { buildConversation } from "../utils/conversation";
import { AI_CONFIG } from "../config/ai";
import { supabase } from "../lib/supabase";

function ChatPage() {
  const [messages, setMessages] = useState([]);
  const [serverStatus, setServerStatus] = useState("Checking...");
  const [isLoading, setIsLoading] = useState(false);
  const isMobile = useMediaQuery("(max-width: 768px)");
  const abortControllerRef = useRef(null);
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
  };
}, []);
   
useEffect(() => {
  async function testSupabase() {
    const { data, error } =
      await supabase.auth.getSession();

    if (error) {
      console.error(
        "Supabase session error:",
        error.message
      );

      return;
    }

    console.log(
      "Supabase client initialized.",
      data.session ? "Signed in" : "Guest"
    );
  }

  testSupabase();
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

async function sendMessage(text) {
  if (
    !text.trim() ||
    text.length > AI_CONFIG.maxMessageLength ||
    isLoading ||
    abortControllerRef.current
  ) {
    return;
  }

  const controller = new AbortController();

  abortControllerRef.current = controller;

  const userMessage = {
    id: crypto.randomUUID(),
    role: "user",
    content: text.trim(),
  };

  // Build conversation context
  const conversation = buildConversation([
    ...messages,
    userMessage,
  ]);

  const assistantId = crypto.randomUUID();

  const assistantMessage = {
    id: assistantId,
    role: "assistant",
    content: "",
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
    await streamChatMessage(conversation, {
      signal: controller.signal,

      onDelta: (delta) => {
        if (controller.signal.aborted) return;

        setMessages((current) =>
          current.map((message) =>
            message.id === assistantId
              ? {
                  ...message,
                  content: message.content + delta,
                }
              : message
          )
        );
      },
    });
  } catch (error) {
    if (!controller.signal.aborted) {
      console.error("Chat streaming error:", error);

      setMessages((current) => [
        ...current
          .filter(
            (message) =>
              message.id !== assistantId ||
              message.content.length > 0
          )
          .map((message) =>
            message.id === assistantId
              ? {
                  ...message,
                  isFailed: true,
                }
              : message
          ),
        {
          id: crypto.randomUUID(),
          role: "assistant",
          type: "error",
          content:
            "Whip couldn't complete the response. Please try again.",
        },
      ]);
    }
  } finally {
    setMessages((current) =>
      current.map((message) =>
        message.id === assistantId
          ? {
              ...message,
              isStreaming: false,
              isStopped: controller.signal.aborted,
            }
          : message
      )
    );

    abortControllerRef.current = null;

    setIsLoading(false);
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
  if (isLoading) return;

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