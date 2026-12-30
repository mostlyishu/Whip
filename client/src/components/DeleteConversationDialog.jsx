import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Trash2,
  LoaderCircle,
  MessageSquare,
  AlertCircle,
} from "lucide-react";

import "../styles/conversation-actions.css";

function DeleteConversationDialog({
  conversation,
  onConfirm,
  onClose,
}) {
  const dialogRef = useRef(null);
  const deletingRef = useRef(false);

  const [isDeleting, setIsDeleting] =
    useState(false);

  const [error, setError] =
    useState(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog.showModal();

    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  function requestClose() {
    if (!deletingRef.current) {
      onClose();
    }
  }

  async function handleDelete() {
    if (deletingRef.current) return;

    deletingRef.current = true;

    setIsDeleting(true);
    setError(null);

    try {
      await onConfirm(conversation.id);
    } catch (error) {
      console.error(
        "Conversation deletion failed:",
        error.code || error.name
      );

      setError(
        error.status === 404
          ? "This conversation is no longer available. Close this dialog and refresh your history."
          : "Unable to confirm deletion. Please check your connection and try again."
      );
    } finally {
      deletingRef.current = false;

      setIsDeleting(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="rename-dialog delete-dialog"
      aria-labelledby="delete-dialog-title"
      aria-describedby="delete-dialog-description"
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
    >
      <div className="rename-panel">
        <header className="rename-header">
          <div className="delete-dialog-icon">
            <Trash2 size={22} />
          </div>

          <h2 id="delete-dialog-title">
            Delete conversation?
          </h2>
        </header>

        <p id="delete-dialog-description">
          You're about to permanently delete:
        </p>

        <div className="delete-conversation-preview">
          <MessageSquare size={18} />

          <span>
            {conversation.title ||
              "Untitled chat"}
          </span>
        </div>

        <p className="delete-warning">
          All messages in this conversation will
          be deleted. This action cannot be
          undone.
        </p>

        {error && (
          <div
            className="rename-error"
            role="alert"
          >
            <AlertCircle size={17} />

            <span>{error}</span>
          </div>
        )}

        <footer className="rename-footer">
          <button
            type="button"
            className="rename-cancel-button"
            onClick={requestClose}
            disabled={isDeleting}
            autoFocus
          >
            Cancel
          </button>

          <button
            type="button"
            className="delete-confirm-button"
            onClick={handleDelete}
            disabled={isDeleting}
          >
            {isDeleting ? (
              <LoaderCircle
                size={16}
                className="history-spinner"
              />
            ) : (
              <Trash2 size={16} />
            )}

            {isDeleting
              ? "Deleting..."
              : "Delete permanently"}
          </button>
        </footer>
      </div>
    </dialog>
  );
}

export default DeleteConversationDialog;