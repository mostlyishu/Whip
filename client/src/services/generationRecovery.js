
import { fetchStoredMessages } from "./conversationSync";
import { getGenerationStatus } from "./api";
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

  let latestState = null;
  let lastError = null;
  let attempts = 0;

  const terminalStatuses = [
    "completed",
    "stopped",
    "failed",
  ];

  // Phase 1: Lightweight status polling

  for (
    let attempt = 1;
    attempt <= RECOVERY_CONFIG.maxAttempts;
    attempt++
  ) {
    signal?.throwIfAborted();

    if (recoverySignal.aborted) break;

    attempts = attempt;

    try {
      const status = await getGenerationStatus(
        conversationId,
        requestId,
        { signal: recoverySignal }
      );

      latestState = {
        status,
        isTerminal:
          terminalStatuses.includes(status),
        assistant: null,
      };

      lastError = null;

      if (latestState.isTerminal) {
        break;
      }
    } catch (error) {
      signal?.throwIfAborted();

      lastError = error;

      if (
        [400, 401, 403, 404, 429].includes(
          error.status
        )
      ) {
        throw error;
      }

      if (recoverySignal.aborted) break;
    }

    if (
      attempt < RECOVERY_CONFIG.maxAttempts
    ) {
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

  // Phase 2: Synchronize the conversation once

  signal?.throwIfAborted();

  if (
    latestState?.isTerminal &&
    !recoverySignal.aborted
  ) {
    try {
      const messages = await fetchStoredMessages(
        conversationId,
        { signal: recoverySignal }
      );

      signal?.throwIfAborted();

      const state = getGenerationState(
        messages,
        requestId
      );

      return {
        resolved: state.isTerminal,
        messages,
        state,
        attempts,
      };
    } catch (error) {
      signal?.throwIfAborted();

      lastError = error;
    }
  }

  return {
    resolved: false,
    messages: null,
    state: latestState,
    error: lastError,
    attempts,
  };
}