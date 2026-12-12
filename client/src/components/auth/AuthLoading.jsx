
import { useState, useEffect } from "react";

import { RefreshCw } from "lucide-react";

import BrandMark from "../ui/BrandMark";

import "../../styles/auth.css";

const LOADING_TIMEOUT = 10000;

function AuthLoading() {
  const [isDelayed, setIsDelayed] = useState(false);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setIsDelayed(true);
    }, LOADING_TIMEOUT);

    return () => {
      window.clearTimeout(timeout);
    };
  }, []);

  function handleRetry() {
    window.location.reload();
  }

  return (
    <main className="auth-loading-screen">
      <div className="auth-loading-content">
        <div
          className="auth-loading-mark"
          aria-hidden="true"
        >
          <div className="auth-loading-ring" />

          <BrandMark size={42} />
        </div>

        <h1>whip.</h1>

        <div role="status" aria-live="polite">
          <p>
            {isDelayed
              ? "This is taking longer than expected."
              : "Preparing your workspace..."}
          </p>
        </div>

        {isDelayed && (
          <div className="auth-loading-recovery">
            <p>
              Check your internet connection or
              try reloading Whip.
            </p>

            <button
              type="button"
              className="auth-retry-button"
              onClick={handleRetry}
            >
              <RefreshCw
                size={16}
                aria-hidden="true"
              />

              Try again
            </button>
          </div>
        )}
      </div>

      <footer>
        Think. Ask. Whip.
      </footer>
    </main>
  );
}

export default AuthLoading;
