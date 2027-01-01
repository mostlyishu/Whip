import { useState, useEffect } from "react";

import useMediaQuery from "../../hooks/useMediaQuery";

const headlines = [
  "What are we building today?",
  "Got an idea? Let's build it.",
  "Curiosity looks good on you.",
  "Think bigger. Ask Whip.",
];

function WelcomeHeadline({ isPaused = false }) {
  const [activeIndex, setActiveIndex] =
    useState(0);

  const prefersReducedMotion = useMediaQuery(
    "(prefers-reduced-motion: reduce)"
  );

  const shouldPause =
    isPaused || prefersReducedMotion;

  useEffect(() => {
    if (shouldPause) return;

    const timer = setInterval(() => {
      setActiveIndex(
        (current) =>
          (current + 1) % headlines.length
      );
    }, 4000);

    return () => clearInterval(timer);
  }, [shouldPause]);

  const previousIndex =
    (activeIndex - 1 + headlines.length) %
    headlines.length;

  return (
    <div
      className={`welcome-headline ${
        shouldPause ? "headline-paused" : ""
      }`}
    >
      <h1
        className="welcome-headline-track"
        aria-label="Welcome to Whip"
      >
        {headlines.map((headline, index) => (
          <span
            key={headline}
            className={[
              "welcome-headline-text",
              index === activeIndex
                ? "is-active"
                : "",
              index === previousIndex
                ? "is-previous"
                : "",
            ]
              .filter(Boolean)
              .join(" ")}
            aria-hidden="true"
          >
            {headline}
          </span>
        ))}
      </h1>
    </div>
  );
}

export default WelcomeHeadline;