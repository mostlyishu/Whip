import { useState, useRef, useEffect } from "react";

import {
  ArrowUp,
  Plus,
  Globe,
  BrainCircuit,
  Square,
  LoaderCircle,
} from "lucide-react";

import "../styles/composer.css";
import { AI_CONFIG } from "../config/ai";

function ChatInput({
  onSendMessage,
  onStopGeneration,
  isLoading,
  isStopping = false,
  isRecovering = false,
  isOpeningConversation = false,
}) {
  const [input, setInput] = useState("");

  const textareaRef = useRef(null);
const isBusy =
  isLoading ||
  isStopping ||
  isRecovering ||
  isOpeningConversation;

const busyLabel = isRecovering
  ? "Synchronizing conversation..."
  : isStopping
    ? "Stopping response..."
    : isOpeningConversation
      ? "Opening conversation..."
      : null;
  const characterCount = input.length;

  const isTooLong =
  characterCount > AI_CONFIG.maxMessageLength;

  const showCharacterCount =
  characterCount >=
  AI_CONFIG.maxMessageLength * 0.8;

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

    if (
      !input.trim() ||
      isBusy ||
      isTooLong
    ) {
      return;
    }

    onSendMessage(input.trim());

    setInput("");
  }

  function handleKeyDown(event) {
    if (event.nativeEvent.isComposing) return;

    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();

      if (
        !input.trim() ||
        isBusy ||
        isTooLong
      ) {
        return;
      }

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

      {showCharacterCount && (
        <div
          className={`composer-character-count ${isTooLong ? "character-limit-exceeded" : ""
            }`}
          role="status"
        >
          {isTooLong && (
            <span>Message is too long</span>
          )}

          <span>
            {characterCount.toLocaleString()} /{" "}
            {AI_CONFIG.maxMessageLength.toLocaleString()}
          </span>
        </div>
      )}
      {busyLabel && (
  <div
    className="composer-progress"
    role="status"
    aria-live="polite"
  >
    {busyLabel}
  </div>
)}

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

        {busyLabel ? (
  <button
    type="button"
    className="send-button composer-busy-button"
    disabled
    aria-label={busyLabel}
    title={busyLabel}
  >
    <LoaderCircle
      size={20}
      className="loading-spinner"
      aria-hidden="true"
    />
  </button>
) : isLoading ? (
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
    disabled={
      !input.trim() ||
      isTooLong ||
      isBusy
    }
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