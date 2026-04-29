import type { FormEvent } from "react";
import type { TranslationKey } from "../lib/i18n";
import { ReadinessState } from "../lib/types";
import type { MarketPrediction } from "../lib/types";

interface SearchBoxProps {
  query: string;
  predictions: MarketPrediction[];
  isLoading: boolean;
  onQueryChange: (query: string) => void;
  onSubmit: (query: string) => void;
  onClear: () => void;
  t: (key: TranslationKey) => string;
}

export function SearchBox({
  query,
  predictions,
  isLoading,
  onQueryChange,
  onSubmit,
  onClear,
  t,
}: SearchBoxProps) {
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit(query);
  };

  return (
    <>
      <form className="searchbar" aria-label="Market search" onSubmit={submit}>
        <div className="search-wrap">
          <input
            value={query}
            onChange={(event) => onQueryChange(event.currentTarget.value)}
            type="search"
            autoComplete="off"
            aria-label={t("searchPlaceholder")}
            placeholder={t("searchPlaceholder")}
          />
          {query ? (
            <button
              className="clear-button"
              type="button"
              onClick={onClear}
              aria-label={t("clearSearch")}
            >
              ×
            </button>
          ) : null}
        </div>
        <button className="search-button" type="submit" disabled={isLoading}>
          {isLoading ? t(ReadinessState.Loading) : t("search")}
        </button>
      </form>

      {query.trim() && predictions.length > 0 ? (
        <div className="quick-row" aria-label="Search predictions">
          {predictions.map((prediction) => (
            <button
              className={`quick-chip ${prediction.market}`}
              type="button"
              key={`${prediction.market}:${prediction.value}`}
              onClick={() => onSubmit(prediction.value)}
            >
              {prediction.value}
            </button>
          ))}
        </div>
      ) : null}
    </>
  );
}
