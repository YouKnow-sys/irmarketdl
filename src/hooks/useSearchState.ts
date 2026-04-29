import { useEffect, useMemo, useRef, useState } from "react";
import { searchApps, searchPredictions } from "../lib/commands";
import { PAGE_SIZE } from "../lib/appDefaults";
import { sortResults } from "../lib/results";
import { Market, SortMode } from "../lib/types";
import type { AppSearchItem, MarketErrorDto, MarketPrediction } from "../lib/types";

export function useSearchState(activeMarkets: Market[], sortMode: SortMode) {
  const [query, setQuery] = useState("");
  const [lastSearch, setLastSearch] = useState("");
  const [predictions, setPredictions] = useState<MarketPrediction[]>([]);
  const [results, setResults] = useState<AppSearchItem[]>([]);
  const [errors, setErrors] = useState<MarketErrorDto[]>([]);
  const [page, setPage] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const searchRunId = useRef(0);

  useEffect(() => {
    let cancelled = false;
    const trimmed = query.trim();

    if (!trimmed) {
      setPredictions([]);
      return;
    }

    const id = window.setTimeout(() => {
      void searchPredictions(trimmed, activeMarkets)
        .then((response) => {
          if (!cancelled) setPredictions(response.predictions.slice(0, 12));
        })
        .catch(() => {
          if (!cancelled) setPredictions([]);
        });
    }, 120);

    return () => {
      cancelled = true;
      window.clearTimeout(id);
    };
  }, [activeMarkets, query]);

  const visibleResults = useMemo(
    () =>
      sortResults(
        results.filter((item) => activeMarkets.includes(item.market)),
        sortMode,
        activeMarkets,
      ),
    [activeMarkets, results, sortMode],
  );
  const visibleErrors = useMemo(
    () => errors.filter((error) => activeMarkets.includes(error.market)),
    [activeMarkets, errors],
  );

  const runSearch = async (nextQuery: string) => runSearchPage(nextQuery, 0);

  const runSearchPage = async (nextQuery: string, nextPage: number) => {
    const runId = searchRunId.current + 1;
    searchRunId.current = runId;
    const trimmed = nextQuery.trim();
    setQuery(nextQuery);

    if (!trimmed || activeMarkets.length === 0) {
      setResults([]);
      setErrors([]);
      setLastSearch("");
      setPage(0);
      return;
    }

    setIsLoading(true);
    setLastSearch(trimmed);
    setPage(nextPage);
    setResults([]);
    setErrors([]);

    let remaining = activeMarkets.length;
    activeMarkets.forEach((market) => {
      void fetchMarket(trimmed, nextPage, market, runId).finally(() => {
        if (searchRunId.current !== runId) return;
        remaining -= 1;
        if (remaining === 0) setIsLoading(false);
      });
    });
  };

  const fetchMarketResults = async (searchQuery: string, searchPage: number, market: Market) => {
    const runId = searchRunId.current;
    setIsLoading(true);
    await fetchMarket(searchQuery, searchPage, market, runId);
    if (searchRunId.current === runId) setIsLoading(false);
  };

  const clearQuery = () => {
    setQuery("");
    setPredictions([]);
  };

  const fetchMarket = async (
    searchQuery: string,
    searchPage: number,
    market: Market,
    runId: number,
  ) => {
    try {
      const response = await searchApps(searchQuery, [market], searchPage * PAGE_SIZE);
      if (searchRunId.current !== runId) return;
      setResults((current) => [
        ...current.filter((item) => item.market !== market),
        ...response.results,
      ]);
      setErrors((current) => [
        ...current.filter((error) => error.market !== market),
        ...response.errors,
      ]);
    } catch (error) {
      if (searchRunId.current !== runId) return;
      setErrors((current) => [
        ...current.filter((item) => item.market !== market),
        { market, message: String(error) },
      ]);
    }
  };

  return {
    query,
    lastSearch,
    predictions,
    visibleResults,
    visibleErrors,
    page,
    isLoading,
    setQuery,
    clearQuery,
    runSearch,
    runSearchPage,
    fetchMarketResults,
  };
}
