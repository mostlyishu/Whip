import { useEffect } from "react";

function useFocusTrap(containerRef, enabled) {
  useEffect(() => {
    if (!enabled) return;

    const container = containerRef.current;

    if (!container) return;

    const previousFocus = document.activeElement;

    function getFocusableElements() {
      return Array.from(
        container.querySelectorAll(
          'button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), [tabindex="0"]'
        )
      ).filter((element) => element.getClientRects().length);
    }

    getFocusableElements()[0]?.focus();

    function handleTab(event) {
      if (event.key !== "Tab") return;

      const elements = getFocusableElements();

      const first = elements[0];
      const last = elements[elements.length - 1];

      if (!first || !last) {
        event.preventDefault();
        return;
      }

      if (!container.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      } else if (
        event.shiftKey &&
        document.activeElement === first
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        document.activeElement === last
      ) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleTab);

    return () => {
      document.removeEventListener("keydown", handleTab);

      if (previousFocus?.isConnected) {
        previousFocus.focus();
      }
    };
  }, [containerRef, enabled]);
}

export default useFocusTrap;