import { useEffect, useState } from "react";
import "./App.css";
import Sidebar from "./components/Sidebar";
import ChatArea from "./components/ChatArea";
import { checkServer } from "./services/api";

function App() {
  const [messages, setMessages] = useState([]);
  const [serverStatus, setServerStatus] = useState("Checking...");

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

  function sendMessage(text) {
    if (!text.trim()) return;

    const newMessage = {
      id: Date.now(),
      role: "user",
      content: text,
    };

    setMessages((currentMessages) => [
      ...currentMessages,
      newMessage,
    ]);
  }

  return (
    <div className="app">
      <Sidebar />

      <ChatArea
        messages={messages}
        onSendMessage={sendMessage}
      />

      <div className="server-status">
        {serverStatus}
      </div>
    </div>
  );
}

export default App;