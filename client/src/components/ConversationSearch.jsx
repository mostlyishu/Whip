import {
  useEffect,
  useRef,
} from "react";

import {
  Search,
  X,
  MessageSquare,
  ArrowUpRight,
  LoaderCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import useConversationSearch from "../hooks/useConversationSearch";

import {
  highlightTitle,
  getConversationTitle,
} from "../utils/searchConversations";

import "../styles/conversation-search.css";

function HighlightedText({
  text,
  query,
}) {
  const parts = highlightTitle(
    text,
    query
  );

  return parts.map(
    (part, index) =>
      part.match ? (
        <mark key={index}>
          {part.text}
        </mark>
      ) : (
        <span key={index}>
          {part.text}
        </span>
      )
  );
}

function ConversationSearch({
  conversations = [],
  activeConversationId,
  historyLoading,
  historyError,
  onRefreshHistory,
  onSelectConversation,
  onClose,
}) {
  const dialogRef = useRef(null);
  const inputRef = useRef(null);

  const {
    query,
    updateQuery,

    canSearch,
    isSearching,

    results: searchResults,
    error: searchError,

    hasMore,
    offset,
    page,

    retry,
    nextPage,
    previousPage,
  } = useConversationSearch();

  const isBlank = !query.trim();

  const results = isBlank
    ? conversations
    : searchResults;

  const isLoading = isBlank
    ? historyLoading
    : isSearching;

  const error = isBlank
    ? historyError
    : searchError;

  const showMinimumQuery =
    !isBlank && !canSearch;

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
    if (
      event.target === event.currentTarget
    ) {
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
      !isLoading &&
      results.length > 0
    ) {
      event.preventDefault();

      selectConversation(
        results[0].id
      );
    }
  }

  function handleRetry() {
    if (isBlank) {
      onRefreshHistory?.();
    } else {
      retry();
    }
  }

  function getResultsLabel() {
    if (isBlank) {
      return "Recent chats";
    }

    if (showMinimumQuery) {
      return "Enter at least 2 characters";
    }

    if (isSearching) {
      return "Searching...";
    }

    if (searchError) {
      return "Search unavailable";
    }

    return `${results.length} ${
      results.length === 1
        ? "result"
        : "results"
    } on this page`;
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
            placeholder="Search titles and messages..."
            aria-label="Search conversation titles and messages"
            autoComplete="off"
            maxLength={200}
            value={query}
            onChange={(event) =>
              updateQuery(event.target.value)
            }
            onKeyDown={handleSearchKeyDown}
          />

          {query && (
            <button
              type="button"
              className="icon-button"
              aria-label="Clear search"
              onClick={() => {
                updateQuery("");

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
          {getResultsLabel()}
        </div>

        <div
          className="chat-search-results"
          aria-busy={Boolean(isLoading)}
        >
          {isLoading && (
            <div className="chat-search-state">
              <LoaderCircle
                size={24}
                className="chat-search-spinner"
              />

              <p>
                {isBlank
                  ? "Loading conversations..."
                  : "Searching your chats..."}
              </p>
            </div>
          )}

          {!isLoading && error && (
            <div className="chat-search-state">
              <p role="alert">{error}</p>

              <button
                type="button"
                className="rename-cancel-button"
                onClick={handleRetry}
              >
                Try again
              </button>
            </div>
          )}

          {showMinimumQuery && (
            <div className="chat-search-state">
              <Search size={28} />

              <p>
                Type a little more to search
                your conversations.
              </p>
            </div>
          )}

          {!isLoading &&
            !error &&
            !showMinimumQuery &&
            results.length === 0 && (
              <div className="chat-search-state">
                <Search size={28} />

                <h3>
                  {isBlank
                    ? "No conversations yet"
                    : "No matching chats"}
                </h3>

                <p>
                  {isBlank
                    ? "Start a conversation with Whip."
                    : "Try a different search or page."}
                </p>
              </div>
            )}

          {results.map((conversation) => {
            const title =
              getConversationTitle(
                conversation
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
                  selectConversation(
                    conversation.id
                  )
                }
                aria-current={
                  isActive
                    ? "true"
                    : undefined
                }
                title={title}
              >
                <MessageSquare
                  size={17}
                  aria-hidden="true"
                />

                <div className="chat-search-result-content">
                  <span className="chat-search-result-title">
                    <HighlightedText
                      text={title}
                      query={query}
                    />
                  </span>

                  {!isBlank &&
                    conversation.snippet && (
                      <span className="chat-search-result-snippet">
                        <HighlightedText
                          text={conversation.snippet}
                          query={query}
                        />
                      </span>
                    )}

                  {!isBlank && (
                    <span className="chat-search-match-type">
                      {conversation.match_type ===
                      "title"
                        ? "Title match"
                        : "Message match"}
                    </span>
                  )}
                </div>

                <ArrowUpRight
                  size={16}
                  className="chat-search-arrow"
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>

        {!isBlank &&
          canSearch &&
          (offset > 0 || hasMore) && (
            <div className="chat-search-pagination">
              <button
                type="button"
                className="icon-button"
                onClick={previousPage}
                disabled={
                  offset === 0 ||
                  isSearching
                }
                aria-label="Previous search page"
              >
                <ChevronLeft size={18} />
              </button>

              <span>Page {page}</span>

              <button
                type="button"
                className="icon-button"
                onClick={nextPage}
                disabled={
                  !hasMore ||
                  isSearching
                }
                aria-label="Next search page"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          )}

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