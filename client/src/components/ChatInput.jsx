import { useState } from "react";

function ChatInput({ onSendMessage, isLoading }) {
  const [input, setInput] = useState("");

  function handleSubmit(event) {
  event.preventDefault();

  if (!input.trim() || isLoading) return;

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
        disabled={isLoading}
      />

      <button
        type="submit"
        disabled={isLoading}
      >
        {isLoading ? "Thinking..." : "Send"}
      </button>
    </form>
  );
}

export default ChatInput;