import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Archive,
  ArchiveRestore,
  MessageSquare,
  RefreshCw,
  LoaderCircle,
  ChevronLeft,
  ChevronRight,
  X,
  Trash2,
} from "lucide-react";

import { getConversations } from "../services/api";

import "../styles/archived-conversations.css";
import "../styles/conversation-actions.css";

const PAGE_SIZE = 25;

function ArchivedConversationsDialog({
  onRestore,
  onDelete,
  onClose,
}) {
  const dialogRef = useRef(null);
  const restoringRef = useRef(false);

  const [page, setPage] = useState(0);
  const [revision, setRevision] = useState(0);

  const [history, setHistory] = useState({
    conversations: [],
    isLoading: true,
    error: null,
  });

  const [
    restoringConversationId,
    setRestoringConversationId,
  ] = useState(null);

  const [restoreError, setRestoreError] =
    useState(null);

  const isRestoring =
    Boolean(restoringConversationId);

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog.showModal();

    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  useEffect(() => {
    const controller =
      new AbortController();

    async function loadArchivedChats() {
      try {
        const data = await getConversations({
          archived: true,
          limit: PAGE_SIZE,
          offset: page * PAGE_SIZE,
          signal: controller.signal,
        });

        if (
          data.success !== true ||
          !Array.isArray(data.conversations)
        ) {
          throw new Error(
            "Invalid archived conversations."
          );
        }

        if (controller.signal.aborted) return;

        setHistory({
          conversations: data.conversations,
          isLoading: false,
          error: null,
        });
      } catch (error) {
        if (controller.signal.aborted) return;

        console.error(
          "Archive loading failed:",
          error.code || error.name
        );

        setHistory({
          conversations: [],
          isLoading: false,
          error:
            "Unable to load archived conversations.",
        });
      }
    }

    loadArchivedChats();

    return () => controller.abort();
  }, [page, revision]);

  function loadPage(nextPage) {
    setRestoreError(null);

    setHistory({
      conversations: [],
      isLoading: true,
      error: null,
    });

    setPage(nextPage);

    setRevision(
      (current) => current + 1
    );
  }

  function requestClose() {
    if (!restoringRef.current) {
      onClose();
    }
  }

  async function handleRestore(conversation) {
    if (restoringRef.current) return;

    restoringRef.current = true;

    setRestoringConversationId(
      conversation.id
    );

    setRestoreError(null);

    try {
      await onRestore(conversation.id);

      // Reload from the first page because
      // removing a record changes pagination.

      loadPage(0);
    } catch (error) {
      console.error(
        "Conversation restore failed:",
        error.code || error.name
      );

      setRestoreError(
        "Unable to confirm restoration. Refresh and try again."
      );
    } finally {
      restoringRef.current = false;

      setRestoringConversationId(null);
    }
  }

  function handleDelete(conversation) {
    if (restoringRef.current) return;

    onDelete(conversation);
  }

  const canGoNext =
    history.conversations.length === PAGE_SIZE;

  return (
    <dialog
      ref={dialogRef}
      className="rename-dialog archived-dialog"
      aria-labelledby="archived-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onClick={(event) => {
        if (
          event.target === event.currentTarget
        ) {
          requestClose();
        }
      }}
    >
      <div className="rename-panel">
        <header className="rename-header">
          <div className="rename-icon">
            <Archive size={20} />
          </div>

          <h2 id="archived-dialog-title">
            Archived chats
          </h2>

          <button
            type="button"
            className="icon-button"
            onClick={() => loadPage(page)}
            disabled={
              history.isLoading || isRestoring
            }
            aria-label="Refresh archived chats"
            title="Refresh"
          >
            <RefreshCw size={17} />
          </button>

          <button
            type="button"
            className="icon-button"
            onClick={requestClose}
            disabled={isRestoring}
            aria-label="Close archived chats"
            autoFocus
          >
            <X size={19} />
          </button>
        </header>

        <p className="archived-description">
          Restore or permanently delete archived
          conversations.
        </p>

        {restoreError && (
          <div
            className="rename-error"
            role="alert"
          >
            {restoreError}
          </div>
        )}

        <div
          className="archived-list"
          aria-busy={history.isLoading}
        >
          {history.isLoading && (
            <div
              className="archived-state"
              role="status"
            >
              <LoaderCircle
                size={24}
                className="history-spinner"
              />

              <p>Loading archived chats...</p>
            </div>
          )}

          {history.error && (
            <div
              className="archived-state"
              role="alert"
            >
              <p>{history.error}</p>

              <button
                type="button"
                className="rename-cancel-button"
                onClick={() => loadPage(page)}
              >
                Try again
              </button>
            </div>
          )}

          {!history.isLoading &&
            !history.error &&
            history.conversations.length === 0 && (
              <div className="archived-state">
                <Archive size={30} />

                <h3>
                  {page === 0
                    ? "No archived chats"
                    : "No more archived chats"}
                </h3>

                <p>
                  {page === 0
                    ? "Archived conversations will appear here."
                    : "Return to the previous page."}
                </p>
              </div>
            )}

          {history.conversations.map(
            (conversation) => (
              <div
                className="archived-item"
                key={conversation.id}
              >
                <MessageSquare
                  size={17}
                  aria-hidden="true"
                />

                <span
                  className="archived-item-title"
                  title={
                    conversation.title ||
                    "Untitled chat"
                  }
                >
                  {conversation.title ||
                    "Untitled chat"}
                </span>

                {/* Restore conversation */}

                <button
                  type="button"
                  className="archive-restore-button"
                  onClick={() =>
                    handleRestore(conversation)
                  }
                  disabled={isRestoring}
                  aria-label={`Restore ${
                    conversation.title ||
                    "Untitled chat"
                  }`}
                >
                  {restoringConversationId ===
                  conversation.id ? (
                    <LoaderCircle
                      size={16}
                      className="history-spinner"
                    />
                  ) : (
                    <ArchiveRestore size={16} />
                  )}

                  <span>
                    {restoringConversationId ===
                    conversation.id
                      ? "Restoring..."
                      : "Restore"}
                  </span>
                </button>

                {/* Permanently delete conversation */}

                <button
                  type="button"
                  className="icon-button archive-delete-button"
                  onClick={() =>
                    handleDelete(conversation)
                  }
                  disabled={isRestoring}
                  aria-label={`Delete ${
                    conversation.title ||
                    "Untitled chat"
                  }`}
                  title="Delete permanently"
                >
                  <Trash2 size={17} />
                </button>
              </div>
            )
          )}
        </div>

        <footer className="archived-footer">
          <button
            type="button"
            className="icon-button"
            disabled={
              page === 0 ||
              history.isLoading ||
              isRestoring
            }
            onClick={() =>
              loadPage(page - 1)
            }
            aria-label="Previous page"
          >
            <ChevronLeft size={18} />
          </button>

          <span>Page {page + 1}</span>

          <button
            type="button"
            className="icon-button"
            disabled={
              !canGoNext ||
              history.isLoading ||
              isRestoring
            }
            onClick={() =>
              loadPage(page + 1)
            }
            aria-label="Next page"
          >
            <ChevronRight size={18} />
          </button>
        </footer>
      </div>
    </dialog>
  );
}

export default ArchivedConversationsDialog;