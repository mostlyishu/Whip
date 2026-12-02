import { useState, useRef, useEffect } from "react";

import {
  ArrowUp,
  Plus,
  Globe,
  BrainCircuit,
  Square,
} from "lucide-react";

import "../styles/composer.css";

function ChatInput({
  onSendMessage,
  onStopGeneration,
  isLoading,
}) {
  const [input, setInput] = useState("");

  const textareaRef = useRef(null);

  useEffect(() => {
    const textarea = textareaRef.current;

    if (textarea) {
      textarea.style.height = "auto";

      textarea.style.height = `${Math.min(
        textarea.scrollHeight,
        200
      )}px`;
    }
  }, [input]);

  function handleSubmit(event) {
    event.preventDefault();

    if (!input.trim() || isLoading) return;

    onSendMessage(input.trim());

    setInput("");
  }

  function handleKeyDown(event) {
    if (event.nativeEvent.isComposing) return;

    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();

      if (!input.trim() || isLoading) return;

      onSendMessage(input.trim());

      setInput("");
    }
  }

  return (
    <form
      className="composer"
      onSubmit={handleSubmit}
    >
      <textarea
        ref={textareaRef}
        value={input}
        onChange={(event) =>
          setInput(event.target.value)
        }
        onKeyDown={handleKeyDown}
        placeholder="Ask Whip anything..."
        aria-label="Message Whip"
        rows={1}
      />

      <div className="composer-toolbar">
        <div className="composer-tools">
          <button
            type="button"
            className="composer-icon-button"
            aria-label="Attach files — coming soon"
            title="Attachments coming soon"
            disabled
          >
            <Plus size={21} />
          </button>

          <button
            type="button"
            className="composer-tool"
            title="Web search coming soon"
            disabled
          >
            <Globe size={15} />
            <span>Search</span>
          </button>

          <button
            type="button"
            className="composer-tool"
            title="Reasoning mode coming soon"
            disabled
          >
            <BrainCircuit size={16} />
            <span>Reason</span>
          </button>
        </div>

        {isLoading ? (
          <button
            type="button"
            className="send-button stop-button"
            onClick={onStopGeneration}
            aria-label="Stop generation"
            title="Stop generation (Esc)"
          >
            <Square
              size={16}
              fill="currentColor"
              strokeWidth={1.5}
            />
          </button>
        ) : (
          <button
            type="submit"
            className="send-button"
            disabled={!input.trim()}
            aria-label="Send message"
            title="Send message"
          >
            <ArrowUp
              size={21}
              strokeWidth={2.5}
            />
          </button>
        )}
      </div>
    </form>
  );
}

export default ChatInput;