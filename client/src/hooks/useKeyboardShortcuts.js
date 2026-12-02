import { useEffect } from "react";
import { isMac } from "../config/shortcuts";

function useKeyboardShortcuts({
  onNewChat,
  onToggleSidebar,
  onFocusComposer,
  onToggleShortcuts,
  onEscape,
  shortcutsOpen,
  mobileSidebarOpen,
}) {
  useEffect(() => {
    function handleKeyDown(event) {
      if (
        event.repeat ||
        event.isComposing ||
        event.defaultPrevented
      ) {
        return;
      }

      const key = event.key.toLowerCase();

      const modifier = isMac
        ? event.metaKey
        : event.ctrlKey;

      if (key === "escape") {
        onEscape?.();
        return;
      }

      if (
        modifier &&
        !event.shiftKey &&
        !event.altKey &&
        key === "/"
      ) {
        event.preventDefault();
        onToggleShortcuts?.();
        return;
      }

      if (shortcutsOpen || mobileSidebarOpen) {
        return;
      }

      if (
        !modifier ||
        !event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      switch (key) {
        case "o":
          event.preventDefault();
          onNewChat?.();
          break;

        case "b":
          event.preventDefault();
          onToggleSidebar?.();
          break;

        case "k":
          event.preventDefault();
          onFocusComposer?.();
          break;

        default:
          break;
      }
    }

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [
    onNewChat,
    onToggleSidebar,
    onFocusComposer,
    onToggleShortcuts,
    onEscape,
    shortcutsOpen,
    mobileSidebarOpen,
  ]);
}

export default useKeyboardShortcuts;