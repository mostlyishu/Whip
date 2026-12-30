import {
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import {
  Ellipsis,
  Pencil,
  Pin,
  PinOff,
  Archive,
  Trash2,
  LoaderCircle,
} from "lucide-react";

function ConversationActions({
  conversation,
  onRename,
  onTogglePin,
  onArchive,
  onDelete,
  isPinning = false,
  isArchiving = false,
  disabled = false,
}) {
  const menuId = useId();
  const menuRef = useRef(null);

  const [isOpen, setIsOpen] = useState(false);

  const isPinned = Boolean(conversation.is_pinned);
  const isBusy = isPinning || isArchiving;

  const PinIcon = isPinned ? PinOff : Pin;

  const pinLabel = isPinned
    ? "Unpin chat"
    : "Pin chat";

  useEffect(() => {
    if (!isOpen) return;

    const menu = menuRef.current;

    function closeMenu() {
      if (menu.matches(":popover-open")) {
        menu.hidePopover();
      }
    }

    window.addEventListener("resize", closeMenu);

    window.addEventListener(
      "scroll",
      closeMenu,
      true
    );

    return () => {
      window.removeEventListener(
        "resize",
        closeMenu
      );

      window.removeEventListener(
        "scroll",
        closeMenu,
        true
      );
    };
  }, [isOpen]);

  function positionMenu(event) {
    const rect =
      event.currentTarget.getBoundingClientRect();

    const menuWidth = 180;
    const menuHeight = 205;

    const left = Math.max(
      8,
      Math.min(
        rect.right - menuWidth,
        window.innerWidth - menuWidth - 8
      )
    );

    const top = Math.max(
      8,
      Math.min(
        rect.bottom + 6,
        window.innerHeight - menuHeight - 8
      )
    );

    menuRef.current.style.left = `${left}px`;
    menuRef.current.style.top = `${top}px`;
  }

  function handleAction(action) {
    menuRef.current.hidePopover();

    action(conversation);
  }

  return (
    <>
      <button
        type="button"
        className="history-action-trigger"
        aria-label={`Actions for ${
          conversation.title || "Untitled chat"
        }`}
        title="Conversation actions"
        popoverTarget={menuId}
        onClick={positionMenu}
        disabled={disabled || isBusy}
        aria-busy={isBusy}
      >
        {isBusy ? (
          <LoaderCircle
            size={16}
            className="history-spinner"
          />
        ) : (
          <Ellipsis size={18} />
        )}
      </button>

      <div
        id={menuId}
        ref={menuRef}
        popover="auto"
        className="conversation-actions-menu"
        onToggle={(event) =>
          setIsOpen(
            event.currentTarget.matches(
              ":popover-open"
            )
          )
        }
      >
        <button
          type="button"
          className="conversation-action-item"
          onClick={() =>
            handleAction(onRename)
          }
          disabled={disabled || isBusy}
        >
          <Pencil size={16} />

          <span>Rename</span>
        </button>

        <button
          type="button"
          className="conversation-action-item"
          onClick={() =>
            handleAction(onTogglePin)
          }
          disabled={disabled || isBusy}
        >
          <PinIcon size={16} />

          <span>{pinLabel}</span>
        </button>

        <button
          type="button"
          className="conversation-action-item"
          onClick={() =>
            handleAction(onArchive)
          }
          disabled={disabled || isBusy}
        >
          <Archive size={16} />

          <span>Archive</span>
        </button>

        <div className="conversation-action-divider" />

        <button
          type="button"
          className="conversation-action-item conversation-action-danger"
          onClick={() =>
            handleAction(onDelete)
          }
          disabled={disabled || isBusy}
        >
          <Trash2 size={16} />

          <span>Delete</span>
        </button>
      </div>
    </>
  );
}

export default ConversationActions;