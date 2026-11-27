import { useState } from "react";

function ChatInput({ onSendMessage }) {
  const [input, setInput] = useState("");

  function handleSubmit(event) {
    event.preventDefault();

    if (!input.trim()) return;

    onSendMessage(input);
    setInput("");
  }

  return (
    <form
      className="chat-input-container"
      onSubmit={handleSubmit}
    >
      <input
        type="text"
        value={input}
        onChange={(event) => setInput(event.target.value)}
        placeholder="Ask Whip anything..."
      />

      <button type="submit">
        Send
      </button>
    </form>
  );
}

export default ChatInput;