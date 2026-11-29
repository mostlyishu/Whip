import { useEffect, useState } from "react";
import "./App.css";
import Sidebar from "./components/Sidebar";
import ChatArea from "./components/ChatArea";
import { checkServer, sendChatMessage } from "./services/api";

function App() {
  const [messages, setMessages] = useState([]);
  const [serverStatus, setServerStatus] = useState("Checking...");
  const [isLoading, setIsLoading] = useState(false);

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

      setMessages((currentMessages) => [
        ...currentMessages,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: "Sorry, I couldn't generate a response.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="app">
      <Sidebar />

      <ChatArea
        messages={messages}
        onSendMessage={sendMessage}
        isLoading={isLoading}
      />

      <div className="server-status">
        {serverStatus}
      </div>
    </div>
  );
}

export default App;