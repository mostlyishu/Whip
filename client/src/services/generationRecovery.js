
import { fetchStoredMessages } from "./conversationSync";
import { getGenerationState } from "../utils/generationState";

const RECOVERY_CONFIG = {
  maxAttempts: 6,
  intervalMs: 1000,
  timeoutMs: 10000,
};

function wait(ms, signal) {
  return new Promise((resolve, reject) => {
    signal?.throwIfAborted();

    function cleanup() {
      signal?.removeEventListener(
        "abort",
        handleAbort
      );
    }

    function handleAbort() {
      clearTimeout(timer);
      cleanup();
      reject(signal.reason);
    }

    const timer = setTimeout(() => {
      cleanup();
      resolve();
    }, ms);

    signal?.addEventListener(
      "abort",
      handleAbort,
      { once: true }
    );
  });
}

export async function recoverGeneration(
  conversationId,
  requestId,
  { signal } = {}
) {
  const timeoutSignal = AbortSignal.timeout(
    RECOVERY_CONFIG.timeoutMs
  );

  const recoverySignal = signal
    ? AbortSignal.any([signal, timeoutSignal])
    : timeoutSignal;

  let latestMessages = null;
  let latestState = null;
  let lastError = null;

  for (
    let attempt = 1;
    attempt <= RECOVERY_CONFIG.maxAttempts;
    attempt++
  ) {
    signal?.throwIfAborted();

    if (recoverySignal.aborted) break;

    try {
      latestMessages = await fetchStoredMessages(
        conversationId,
        { signal: recoverySignal }
      );

      latestState = getGenerationState(
        latestMessages,
        requestId
      );

      lastError = null;

      if (latestState.isTerminal) {
        return {
          resolved: true,
          messages: latestMessages,
          state: latestState,
          attempts: attempt,
        };
      }
    } catch (error) {
      signal?.throwIfAborted();

      lastError = error;

      if (
        [400, 401, 403, 404].includes(error.status)
      ) {
        throw error;
      }

      if (recoverySignal.aborted) break;
    }

    if (attempt < RECOVERY_CONFIG.maxAttempts) {
      try {
        await wait(
          RECOVERY_CONFIG.intervalMs,
          recoverySignal
        );
      } catch (error) {
        signal?.throwIfAborted();

        if (timeoutSignal.aborted) break;

        throw error;
      }
    }
  }

  return {
    resolved: false,
    messages: latestMessages,
    state: latestState,
    error: lastError,
  };
}
