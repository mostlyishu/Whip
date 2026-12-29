import { useEffect, useRef, useState } from "react";

import {
  Pencil,
  X,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import {
  MAX_CONVERSATION_TITLE_LENGTH,
  validateConversationTitle,
} from "../utils/renameConversation";

import { getApiErrorMessage } from "../utils/apiErrors";

import "../styles/conversation-actions.css";

function RenameConversationDialog({
  conversation,
  onSave,
  onClose,
}) {
  const dialogRef = useRef(null);
  const inputRef = useRef(null);
  const savingRef = useRef(false);

  const [title, setTitle] = useState(
    conversation.title || "Untitled chat"
  );

  const [error, setError] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog.showModal();

    inputRef.current?.focus();
    inputRef.current?.select();

    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  function requestClose() {
    if (!savingRef.current) {
      onClose();
    }
  }

  function handleCancel(event) {
    event.preventDefault();
    requestClose();
  }

  function handleBackdropClick(event) {
    if (event.target === event.currentTarget) {
      requestClose();
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (savingRef.current) return;

    const validationError =
      validateConversationTitle(title);

    if (validationError) {
      setError(validationError);
      return;
    }

    const normalizedTitle = title.trim();

    if (normalizedTitle === conversation.title) {
      onClose();
      return;
    }

    savingRef.current = true;
    setIsSaving(true);
    setError(null);

    try {
      await onSave(
        conversation.id,
        normalizedTitle
      );

      onClose();
    } catch (error) {
      setError(getApiErrorMessage(error));
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="rename-dialog"
      aria-labelledby="rename-dialog-title"
      onCancel={handleCancel}
      onClick={handleBackdropClick}
    >
      <form
        className="rename-panel"
        onSubmit={handleSubmit}
        aria-busy={isSaving}
      >
        <header className="rename-header">
          <div className="rename-icon">
            <Pencil size={20} />
          </div>

          <h2 id="rename-dialog-title">
            Rename conversation
          </h2>

          <button
            type="button"
            className="icon-button"
            onClick={requestClose}
            disabled={isSaving}
            aria-label="Close rename dialog"
          >
            <X size={19} />
          </button>
        </header>

        <label
          htmlFor="conversation-title-input"
          className="rename-label"
        >
          Conversation title
        </label>

        <input
          ref={inputRef}
          id="conversation-title-input"
          className="rename-input"
          type="text"
          placeholder="Enter a title"
          value={title}
          maxLength={MAX_CONVERSATION_TITLE_LENGTH}
          disabled={isSaving}
          autoComplete="off"
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? "rename-error" : undefined
          }
          onChange={(event) => {
            setTitle(event.target.value);
            setError(null);
          }}
        />

        <div className="rename-character-count">
          {title.length}/{MAX_CONVERSATION_TITLE_LENGTH}
        </div>

        {error && (
          <div
            id="rename-error"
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
            disabled={isSaving}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="rename-save-button"
            disabled={isSaving}
          >
            {isSaving && (
              <LoaderCircle
                size={16}
                className="rename-spinner"
              />
            )}

            {isSaving ? "Saving..." : "Save changes"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}

export default RenameConversationDialog;