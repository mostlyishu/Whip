import {
  useState,
  useEffect,
} from "react";

import {
  searchStoredConversations,
} from "../services/api";

import {
  getApiErrorMessage,
} from "../utils/apiErrors";

const SEARCH_CONFIG = {
  minQueryLength: 2,
  maxQueryLength: 200,
  debounceMs: 350,
  timeoutMs: 12000,
  pageSize: 25,
  maxOffset: 100000,
};

function useConversationSearch() {
  const [query, setQuery] = useState("");
  const [offset, setOffset] = useState(0);
  const [revision, setRevision] = useState(0);

  const [search, setSearch] = useState({
    key: null,
    results: [],
    hasMore: false,
    error: null,
  });

  const normalizedQuery = query.trim();

  const canSearch =
    normalizedQuery.length >=
      SEARCH_CONFIG.minQueryLength &&
    normalizedQuery.length <=
      SEARCH_CONFIG.maxQueryLength;

  const requestKey = JSON.stringify([
    normalizedQuery,
    offset,
    revision,
  ]);

  const isCurrent =
    canSearch &&
    search.key === requestKey;

  const isSearching =
    canSearch && !isCurrent;

  useEffect(() => {
    if (!canSearch) return;

    const controller =
      new AbortController();

    let active = true;
    let timeoutId;

    const debounceId = setTimeout(
      async () => {
        timeoutId = setTimeout(() => {
          if (!active) return;

          controller.abort();

          setSearch({
            key: requestKey,
            results: [],
            hasMore: false,
            error:
              "Search timed out. Please try again.",
          });
        }, SEARCH_CONFIG.timeoutMs);

        try {
          const data =
            await searchStoredConversations(
              normalizedQuery,
              {
                limit: SEARCH_CONFIG.pageSize,
                offset,
                signal: controller.signal,
              }
            );

          if (
            !active ||
            controller.signal.aborted
          ) {
            return;
          }

          setSearch({
            key: requestKey,
            results: data.results,
            hasMore: data.pagination.hasMore,
            error: null,
          });
        } catch (error) {
          if (
            !active ||
            controller.signal.aborted
          ) {
            return;
          }

          console.error(
            "Conversation search failed:",
            error.code || error.name
          );

          const knownErrors = [
            "AUTH_REQUIRED",
            "SESSION_EXPIRED",
            "AUTH_UNAVAILABLE",
            "NETWORK_ERROR",
            "RATE_LIMITED",
            "FORBIDDEN",
          ];

          setSearch({
            key: requestKey,
            results: [],
            hasMore: false,

            error: knownErrors.includes(
              error.code
            )
              ? getApiErrorMessage(error)
              : "Unable to search conversations. Please try again.",
          });
        } finally {
          clearTimeout(timeoutId);
        }
      },

      SEARCH_CONFIG.debounceMs
    );

    return () => {
      active = false;

      clearTimeout(debounceId);
      clearTimeout(timeoutId);

      controller.abort();
    };
  }, [
    canSearch,
    normalizedQuery,
    offset,
    requestKey,
  ]);

  const hasMore =
    isCurrent &&
    search.hasMore &&
    offset + SEARCH_CONFIG.pageSize <=
      SEARCH_CONFIG.maxOffset;

  function updateQuery(value) {
    setQuery(value);
    setOffset(0);

    setRevision(
      (current) => current + 1
    );
  }

  function retry() {
    setRevision(
      (current) => current + 1
    );
  }

  function nextPage() {
    if (isSearching || !hasMore) {
      return;
    }

    setOffset(
      (current) =>
        current + SEARCH_CONFIG.pageSize
    );

    setRevision(
      (current) => current + 1
    );
  }

  function previousPage() {
    if (isSearching || offset === 0) {
      return;
    }

    setOffset(
      (current) =>
        Math.max(
          0,
          current - SEARCH_CONFIG.pageSize
        )
    );

    setRevision(
      (current) => current + 1
    );
  }

  return {
    query,
    updateQuery,

    canSearch,
    isSearching,

    results: isCurrent
      ? search.results
      : [],

    error: isCurrent
      ? search.error
      : null,

    hasMore,
    offset,

    page:
      Math.floor(
        offset / SEARCH_CONFIG.pageSize
      ) + 1,

    retry,
    nextPage,
    previousPage,
  };
}

export default useConversationSearch;