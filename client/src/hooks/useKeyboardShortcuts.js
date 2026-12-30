import { useEffect } from "react";
import { isMac } from "../config/shortcuts";

function useKeyboardShortcuts({
  onNewChat,
  onToggleSidebar,
  onFocusComposer,
  onToggleShortcuts,
  onToggleSearch,
  onEscape,
  shortcutsOpen,
  searchOpen,
  mobileSidebarOpen,
  renameOpen,
  archivesOpen,
}) {
  useEffect(() => {
    function handleKeyDown(event) {
      if (renameOpen || archivesOpen) return;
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

      if (
        modifier &&
        !event.shiftKey &&
        !event.altKey &&
        key === "k" &&
        !shortcutsOpen
      ) {
        event.preventDefault();
        onToggleSearch?.();
        return;
      }

      // Let the search dialog handle its own keys.
      if (searchOpen) return;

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
    onToggleSearch,
    onEscape,
    shortcutsOpen,
    searchOpen,
    mobileSidebarOpen,
    renameOpen,
    archivesOpen,
  ]);
}

export default useKeyboardShortcuts;