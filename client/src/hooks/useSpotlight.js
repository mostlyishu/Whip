import { useCallback } from "react";

function useSpotlight() {
  const onPointerMove = useCallback((event) => {
    if (event.pointerType === "touch") {
      return;
    }

    if (
      window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches
    ) {
      return;
    }

    const element = event.currentTarget;

    const rect =
      element.getBoundingClientRect();

    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    element.style.setProperty(
      "--spotlight-x",
      `${x}px`
    );

    element.style.setProperty(
      "--spotlight-y",
      `${y}px`
    );
  }, []);

  const onPointerLeave = useCallback((event) => {
    const element = event.currentTarget;

    element.style.removeProperty(
      "--spotlight-x"
    );

    element.style.removeProperty(
      "--spotlight-y"
    );
  }, []);

  return {
    onPointerMove,
    onPointerLeave,
  };
}

export default useSpotlight;