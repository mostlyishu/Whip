import {
  useEffect,
  useRef,
  useState,
} from "react";
import ChatInput from "./ChatInput";
import WelcomeScreen from "./WelcomeScreen";
import Message from "./Message";
import { Menu } from "lucide-react";

function ChatArea({
  messages,
  onSendMessage,
  onStopGeneration,
  isLoading,
  isStopping,
  isRecovering,
  isMobile,
  onToggleSidebar,
  isOpeningConversation,
  conversationOpenError,
}) {
  const messagesEndRef = useRef(null);
  const [hasWelcomeDraft, setHasWelcomeDraft] =
  useState(false);

  const hasMessages = messages.length > 0;
  const isWaitingForResponse =
  isLoading &&
  !isStopping &&
  !isRecovering &&
  messages.some(
    (message) =>
      message.isStreaming &&
      !message.content
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "instant",
      block: "end",
    });
  }, [messages, isLoading]);

  return (
    <main className="chat-area">
      <header className="chat-header">
  {isMobile && (
    <button
      type="button"
      className="icon-button mobile-menu-button"
      onClick={onToggleSidebar}
      aria-label="Open navigation"
    >
      <Menu size={22} />
    </button>
  )}

  <div className="model-label">
    <span className="model-dot" />
    <h2>Whip Intelligence</h2>
  </div>
</header>
{conversationOpenError && (
  <div
    className="conversation-open-error"
    role="alert"
  >
    {conversationOpenError}
  </div>
)}

      <section className="chat-content">
        {!hasMessages ? (
          <WelcomeScreen onSuggestion={onSendMessage}
          isHeadlinePaused={hasWelcomeDraft}>
            <ChatInput
              onSendMessage={onSendMessage}
              onStopGeneration={onStopGeneration}
              isLoading={isLoading}
              isStopping={isStopping}
              isRecovering={isRecovering}
              isOpeningConversation={isOpeningConversation}
              onDraftPresenceChange={setHasWelcomeDraft}
            />
          </WelcomeScreen>
        ) : (
          <div className="messages">
              {messages
                .filter(
                  (message) =>
                    !message.isStreaming ||
                    message.content.length > 0
                )
                .map((message) => (
                  <Message
                    key={message.id}
                    message={message}
                  />
                ))}

            {isWaitingForResponse && (
  <div className="thinking-indicator"
                                  role="status"
                                  aria-live="polite"
                              >
                <span />
                <span />
                <span />
                <small>Whip is thinking</small>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </section>

      {hasMessages && (
        <div className="chat-composer-wrapper">
          <ChatInput
            onSendMessage={onSendMessage}
            onStopGeneration={onStopGeneration}
            isLoading={isLoading}
            isStopping={isStopping}
            isRecovering={isRecovering}
            isOpeningConversation={isOpeningConversation}
          />
        </div>
      )}

      <footer className="chat-footer">
        Think. Ask. Whip.
      </footer>
    </main>
  );
}

export default ChatArea;