import { useEffect, useId, useRef, useState } from "react";
import { Ellipsis, Pencil } from "lucide-react";

function ConversationActions({
  conversation,
  onRename,
  disabled = false,
}) {
  const menuId = useId();
  const menuRef = useRef(null);

  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const menu = menuRef.current;

    function closeMenu() {
      if (menu.matches(":popover-open")) {
        menu.hidePopover();
      }
    }

    window.addEventListener("resize", closeMenu);
    window.addEventListener("scroll", closeMenu, true);

    return () => {
      window.removeEventListener("resize", closeMenu);
      window.removeEventListener("scroll", closeMenu, true);
    };
  }, [isOpen]);

  function positionMenu(event) {
    const rect =
      event.currentTarget.getBoundingClientRect();

    const menuWidth = 180;
    const menuHeight = 58;

    const left = Math.max(
      8,
      Math.min(
        rect.right - menuWidth,
        window.innerWidth - menuWidth - 8
      )
    );

    const top =
      rect.bottom + menuHeight + 12 <
      window.innerHeight
        ? rect.bottom + 6
        : Math.max(8, rect.top - menuHeight - 6);

    menuRef.current.style.left = `${left}px`;
    menuRef.current.style.top = `${top}px`;
  }

  function handleRename() {
    menuRef.current.hidePopover();
    onRename(conversation);
  }

  return (
    <>
      <button
        type="button"
        className="history-action-trigger"
        aria-label={`Actions for ${conversation.title}`}
        title="Conversation actions"
        popoverTarget={menuId}
        onClick={positionMenu}
        disabled={disabled}
      >
        <Ellipsis size={18} />
      </button>

      <div
        id={menuId}
        ref={menuRef}
        popover="auto"
        className="conversation-actions-menu"
        onToggle={(event) =>
          setIsOpen(
            event.currentTarget.matches(":popover-open")
          )
        }
      >
        <button
          type="button"
          className="conversation-action-item"
          onClick={handleRename}
        >
          <Pencil size={16} />
          <span>Rename</span>
        </button>
      </div>
    </>
  );
}

export default ConversationActions;