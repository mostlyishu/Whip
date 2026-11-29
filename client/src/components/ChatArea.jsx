import ChatInput from "./ChatInput";

function ChatArea({ messages, onSendMessage, isLoading }) {
  return (
    <main className="chat-area">
      <header className="chat-header">
        <h2>Whip</h2>
      </header>

      <section className="chat-content">
        {messages.length === 0 ? (
          <div className="welcome-message">
            <h1>Think. Ask. Whip.</h1>
            <p>Your personal AI workspace.</p>
          </div>
        ) : (
          <div className="messages">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`message ${message.role}`}
              >
                {message.content}
              </div>
            ))}

            {isLoading && (
              <div className="message assistant">
                Whip is thinking...
              </div>
            )}
          </div>
        )}
      </section>

      <ChatInput
        onSendMessage={onSendMessage}
        isLoading={isLoading}
      />
    </main>
  );
}

export default ChatArea;