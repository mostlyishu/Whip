import {
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
} from "react";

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

function resizeTextarea(textarea) {
  if (!textarea) return;

  textarea.style.height = "auto";

  textarea.style.height = `${Math.min(
    textarea.scrollHeight,
    200
  )}px`;
}

function ChatInput({
  onSendMessage,
  onStopGeneration,
  isLoading,
  isStopping = false,
  isRecovering = false,
  isOpeningConversation = false,
  onDraftPresenceChange,
}) {
  const [input, setInput] = useState("");

  const textareaRef = useRef(null);

  // Composer states

  const composerState = isRecovering
    ? "recovering"
    : isStopping
      ? "stopping"
      : isOpeningConversation
        ? "opening"
        : isLoading
          ? "generating"
          : "idle";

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

  const isGenerating =
    composerState === "generating";

  const canSend =
    composerState === "idle" &&
    Boolean(input.trim()) &&
    !isTooLong;

  const actionLabel =
    busyLabel ||
    (isGenerating
      ? "Stop generation"
      : "Send message");

  const showCharacterCount =
    characterCount >=
    AI_CONFIG.maxMessageLength * 0.8;

  // Automatically resize textarea

// Resize before the browser paints

useLayoutEffect(() => {
  resizeTextarea(textareaRef.current);
}, [input]);

// Adjust when the composer width changes

useEffect(() => {
  const textarea = textareaRef.current;
  const composer = textarea?.form;

  if (
    !textarea ||
    !composer ||
    typeof ResizeObserver === "undefined"
  ) {
    return;
  }

  let lastWidth = composer.clientWidth;

  const observer = new ResizeObserver(() => {
    const currentWidth = composer.clientWidth;

    if (currentWidth === lastWidth) return;

    lastWidth = currentWidth;

    resizeTextarea(textarea);
  });

  observer.observe(composer);

  return () => observer.disconnect();
}, []);

  // Magnetic button interaction

  function handleActionPointerMove(event) {
    if (
      event.pointerType !== "mouse" ||
      event.currentTarget.disabled ||
      window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches
    ) {
      return;
    }

    const button = event.currentTarget;

    const rect =
      button.getBoundingClientRect();

    const x =
      event.clientX -
      rect.left -
      rect.width / 2;

    const y =
      event.clientY -
      rect.top -
      rect.height / 2;

    button.style.setProperty(
      "--magnetic-x",
      `${x * 0.15}px`
    );

    button.style.setProperty(
      "--magnetic-y",
      `${y * 0.15}px`
    );
  }

  function handleActionPointerLeave(event) {
    event.currentTarget.style.removeProperty(
      "--magnetic-x"
    );

    event.currentTarget.style.removeProperty(
      "--magnetic-y"
    );
  }
   
  function handleInputChange(event) {
  const nextInput = event.target.value;

  setInput(nextInput);

  onDraftPresenceChange?.(
    nextInput.length > 0
  );
}
  // Send message

  function handleSubmit(event) {
  event.preventDefault();

  if (!canSend) return;

  onSendMessage(input.trim());

  setInput("");

  onDraftPresenceChange?.(false);
}

  // Keyboard submission

  function handleKeyDown(event) {
    if (event.nativeEvent.isComposing) return;

    if (
      event.key === "Enter" &&
      !event.shiftKey
    ) {
      handleSubmit(event);
    }
  }

  return (
    <form
      className="composer"
      data-state={composerState}
      onSubmit={handleSubmit}
    >
      {/* Message textarea */}

      <textarea
        ref={textareaRef}
        value={input}
        onChange={handleInputChange}
        onKeyDown={handleKeyDown}
        placeholder="Ask Whip anything..."
        aria-label="Message Whip"
        aria-invalid={isTooLong || undefined}
        rows={1}
      />

      {/* Character counter */}

      {showCharacterCount && (
        <div
          className={`composer-character-count ${
            isTooLong
              ? "character-limit-exceeded"
              : ""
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

      {/* Generation progress */}

      {busyLabel && (
        <div
          className="composer-progress"
          role="status"
          aria-live="polite"
        >
          {busyLabel}
        </div>
      )}

      {/* Composer toolbar */}

      <div className="composer-toolbar">
        <div className="composer-tools">

          {/* Attachment */}

          <button
            type="button"
            className="composer-icon-button"
            aria-label="Attach files — coming soon"
            title="Attachments coming soon"
            disabled
          >
            <Plus
              size={21}
              aria-hidden="true"
            />
          </button>

          {/* Web search */}

          <button
            type="button"
            className="composer-tool"
            aria-label="Web search — coming soon"
            title="Web search coming soon"
            disabled
          >
            <Globe
              size={15}
              aria-hidden="true"
            />

            <span>Search</span>
          </button>

          {/* Reasoning */}

          <button
            type="button"
            className="composer-tool"
            aria-label="Reasoning mode — coming soon"
            title="Reasoning mode coming soon"
            disabled
          >
            <BrainCircuit
              size={16}
              aria-hidden="true"
            />

            <span>Reason</span>
          </button>
        </div>

        {/* Magnetic action button */}

        <button
          type={
            composerState === "idle"
              ? "submit"
              : "button"
          }
          className={[
            "send-button",

            isGenerating
              ? "stop-button"
              : "",

            busyLabel
              ? "composer-busy-button"
              : "",
          ]
            .filter(Boolean)
            .join(" ")}
          onClick={
            isGenerating
              ? onStopGeneration
              : undefined
          }
          onPointerMove={
            handleActionPointerMove
          }
          onPointerLeave={
            handleActionPointerLeave
          }
          onPointerCancel={
            handleActionPointerLeave
          }
          disabled={
            !isGenerating && !canSend
          }
          aria-label={actionLabel}
          title={
            isGenerating
              ? "Stop generation (Esc)"
              : actionLabel
          }
        >
          <span
            className="composer-magnetic-icon"
            aria-hidden="true"
          >
            <span
              className="composer-action-icon"
              key={composerState}
            >
              {busyLabel ? (
                <LoaderCircle
                  size={20}
                  className="loading-spinner"
                />
              ) : isGenerating ? (
                <Square
                  size={15}
                  fill="currentColor"
                  strokeWidth={1.5}
                />
              ) : (
                <ArrowUp
                  size={22}
                  strokeWidth={2.5}
                />
              )}
            </span>
          </span>
        </button>
      </div>
    </form>
  );
}

export default ChatInput;