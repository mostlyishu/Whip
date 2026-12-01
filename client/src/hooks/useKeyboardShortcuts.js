import { useEffect } from "react";

function useKeyboardShortcuts({
  onNewChat,
  onToggleSidebar,
  onFocusComposer,
}) {
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.isComposing || event.repeat) return;

      const modifier = event.metaKey || event.ctrlKey;

      if (!modifier || !event.shiftKey || event.altKey) {
        return;
      }

      switch (event.key.toLowerCase()) {
        case "o":
          event.preventDefault();
          onNewChat();
          break;

        case "b":
          event.preventDefault();
          onToggleSidebar();
          break;

        case "k":
          event.preventDefault();
          onFocusComposer();
          break;

        default:
          break;
      }
    }

    window.addEventListener("keydown", handleKeyDown);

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
  ]);
}

export default useKeyboardShortcuts;