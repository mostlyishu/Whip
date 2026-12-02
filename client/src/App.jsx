import { useEffect, useState, useRef } from "react";
import "./App.css";
import Sidebar from "./components/Sidebar";
import ChatArea from "./components/ChatArea";
import {
  checkServer,
  streamChatMessage,
} from "./services/api";
import useMediaQuery from "./hooks/useMediaQuery";
import useKeyboardShortcuts from "./hooks/useKeyboardShortcuts";

function App() {
  const [messages, setMessages] = useState([]);
  const [serverStatus, setServerStatus] = useState("Checking...");
  const [isLoading, setIsLoading] = useState(false);
  const isMobile = useMediaQuery("(max-width: 768px)");
  const abortControllerRef = useRef(null);
  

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
  if (!isMobile || !mobileSidebarOpen) return;

  function handleEscape(event) {
    if (event.key === "Escape") {
      setMobileSidebarOpen(false);
    }
  }

  window.addEventListener("keydown", handleEscape);

  return () => {
    window.removeEventListener(
      "keydown",
      handleEscape
    );
  };
}, [isMobile, mobileSidebarOpen]);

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

  const assistantId = crypto.randomUUID();

  const assistantMessage = {
    id: assistantId,
    role: "assistant",
    content: "",
    isStreaming: true,
    isStopped: false,
  };

  setMessages((current) => [
    ...current,
    userMessage,
    assistantMessage,
  ]);

  setIsLoading(true);

  try {
    await streamChatMessage(text.trim(), {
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
    if (controller.signal.aborted) {
      setMessages((current) =>
        current.map((message) =>
          message.id === assistantId
            ? {
                ...message,
                isStopped: true,
              }
            : message
        )
      );
    } else {
      console.error("Chat streaming error:", error);

      setMessages((current) => [
        ...current.filter(
          (message) =>
            message.id !== assistantId ||
            message.content.length > 0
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

    document.querySelector(
      ".composer textarea"
    )?.focus();
  },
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
  </div>
);
}

export default App;