import { useEffect, useRef, useState } from "react";

import {
  Search,
  X,
  MessageSquare,
  ArrowUpRight,
  LoaderCircle,
} from "lucide-react";

import {
  searchConversations,
  highlightTitle,
  getConversationTitle,
} from "../utils/searchConversations";

import "../styles/conversation-search.css";

function ConversationSearch({
  conversations = [],
  activeConversationId,
  historyLoading,
  historyError,
  onSelectConversation,
  onClose,
}) {
  const dialogRef = useRef(null);
  const inputRef = useRef(null);

  const [query, setQuery] = useState("");

  const results = searchConversations(
    conversations,
    query
  );

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog.showModal();

    inputRef.current?.focus();

    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  function handleCancel(event) {
    event.preventDefault();
    onClose();
  }

  function handleBackdropClick(event) {
    if (event.target === event.currentTarget) {
      onClose();
    }
  }

  function selectConversation(id) {
    onClose();
    onSelectConversation(id);
  }

  function handleSearchKeyDown(event) {
    if (
      event.key === "Enter" &&
      !event.nativeEvent.isComposing &&
      results.length > 0
    ) {
      event.preventDefault();

      selectConversation(results[0].id);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="chat-search-dialog"
      aria-labelledby="chat-search-title"
      onCancel={handleCancel}
      onClick={handleBackdropClick}
    >
      <div className="chat-search-panel">
        <header className="chat-search-header">
          <h2 id="chat-search-title">
            Search chats
          </h2>

          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Close chat search"
            title="Close"
          >
            <X size={20} />
          </button>
        </header>

        <div className="chat-search-field">
          <Search size={20} />

          <input
            ref={inputRef}
            type="text"
            placeholder="Search conversation titles..."
            aria-label="Search conversation titles"
            autoComplete="off"
            maxLength={200}
            value={query}
            onChange={(event) =>
              setQuery(event.target.value)
            }
            onKeyDown={handleSearchKeyDown}
          />

          {query && (
            <button
              type="button"
              className="icon-button"
              aria-label="Clear search"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div
          className="chat-search-label"
          role="status"
        >
          {query.trim()
            ? `${results.length} matching ${
                results.length === 1
                  ? "conversation"
                  : "conversations"
              }`
            : "Recent chats"}
        </div>

        <div className="chat-search-results">
          {historyLoading && (
            <div className="chat-search-state">
              <LoaderCircle
                size={22}
                className="chat-search-spinner"
              />

              <p>Loading conversations...</p>
            </div>
          )}

          {!historyLoading && historyError && (
            <div className="chat-search-state">
              <p>Unable to load chat history.</p>
            </div>
          )}

          {!historyLoading &&
            !historyError &&
            results.length === 0 && (
              <div className="chat-search-state">
                <Search size={28} />

                <h3>
                  {query.trim()
                    ? "No matching chats"
                    : "No conversations yet"}
                </h3>

                <p>
                  {query.trim()
                    ? "Try a different search."
                    : "Start a conversation with Whip."}
                </p>
              </div>
            )}

          {results.map((conversation) => {
            const title =
              getConversationTitle(conversation);

            const parts = highlightTitle(
              title,
              query
            );

            const isActive =
              conversation.id ===
              activeConversationId;

            return (
              <button
                type="button"
                key={conversation.id}
                className={`chat-search-result ${
                  isActive ? "active" : ""
                }`}
                onClick={() =>
                  selectConversation(conversation.id)
                }
                aria-current={
                  isActive ? "true" : undefined
                }
                title={title}
              >
                <MessageSquare size={17} />

                <span className="chat-search-result-title">
                  {parts.map((part, index) =>
                    part.match ? (
                      <mark key={index}>
                        {part.text}
                      </mark>
                    ) : (
                      <span key={index}>
                        {part.text}
                      </span>
                    )
                  )}
                </span>

                <ArrowUpRight
                  size={16}
                  className="chat-search-arrow"
                />
              </button>
            );
          })}
        </div>

        <footer className="chat-search-footer">
          <span>
            <kbd>Tab</kbd> Navigate
          </span>

          <span>
            <kbd>Enter</kbd> Open
          </span>

          <span>
            <kbd>Esc</kbd> Close
          </span>
        </footer>
      </div>
    </dialog>
  );
}

export default ConversationSearch;