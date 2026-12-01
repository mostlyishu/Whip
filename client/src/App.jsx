import { useEffect, useState } from "react";
import "./App.css";
import Sidebar from "./components/Sidebar";
import ChatArea from "./components/ChatArea";
import { checkServer, sendChatMessage } from "./services/api";
import useMediaQuery from "./hooks/useMediaQuery";
import useKeyboardShortcuts from "./hooks/useKeyboardShortcuts";

function App() {
  const [messages, setMessages] = useState([]);
  const [serverStatus, setServerStatus] = useState("Checking...");
  const [isLoading, setIsLoading] = useState(false);
  const isMobile = useMediaQuery("(max-width: 768px)");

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
    if (!text.trim() || isLoading) return;

    const userMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: text,
    };

    setMessages((currentMessages) => [
      ...currentMessages,
      userMessage,
    ]);

    setIsLoading(true);

    try {

      const data = await sendChatMessage(text);

      const assistantMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: data.response,
      };

      setMessages((currentMessages) => [
        ...currentMessages,
        assistantMessage,
      ]);
    } catch (error) {
      console.error("Chat error:", error);

      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          type: "error",
          content:
            "Whip couldn't generate a response. Please try again.",
        },
      ]);
    } finally {
      setIsLoading(false);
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