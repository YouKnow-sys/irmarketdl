import type { TranslationKey } from "../lib/i18n";
import { marketLabel } from "../lib/format";
import { Market, SortMode } from "../lib/types";
import type { AppSearchItem } from "../lib/types";

interface ControlsPanelProps {
  activeMarkets: Market[];
  sortMode: SortMode;
  results: AppSearchItem[];
  disabledMarkets: Market[];
  onToggleMarket: (market: Market) => void;
  onSortChange: (sortMode: SortMode) => void;
  t: (key: TranslationKey) => string;
}

export function ControlsPanel({
  activeMarkets,
  sortMode,
  results,
  disabledMarkets,
  onToggleMarket,
  onSortChange,
  t,
}: ControlsPanelProps) {
  const avgRating =
    results.length === 0
      ? "0.0"
      : (results.reduce((sum, item) => sum + item.rating, 0) / results.length).toFixed(1);

  return (
    <aside className="panel controls">
      <div className="panel-head">
        <p className="panel-title">{t("searchScope")}</p>
        <span className="count">
          {activeMarkets.length} {activeMarkets.length === 1 ? "market" : "markets"}
        </span>
      </div>
      <div className="control-body">
        <div className="field">
          <label>{t("marketFilter")}</label>
          <div className="market-grid">
            <button
              className="market-toggle bazaar"
              type="button"
              aria-pressed={activeMarkets.includes(Market.Bazaar)}
              disabled={disabledMarkets.includes(Market.Bazaar)}
              onClick={() => onToggleMarket(Market.Bazaar)}
            >
              <span>Bazaar</span>
              <span>{t("bazaarApi")}</span>
            </button>
            <button
              className="market-toggle myket"
              type="button"
              aria-pressed={activeMarkets.includes(Market.Myket)}
              disabled={disabledMarkets.includes(Market.Myket)}
              onClick={() => onToggleMarket(Market.Myket)}
            >
              <span>Myket</span>
              <span>{t("myketApi")}</span>
            </button>
          </div>
        </div>

        <div className="field">
          <label htmlFor="sortBy">{t("sortResults")}</label>
          <select
            id="sortBy"
            value={sortMode}
            onChange={(event) => onSortChange(event.currentTarget.value as SortMode)}
          >
            <option value={SortMode.Relevance}>{t("sortRelevance")}</option>
            <option value={SortMode.Rating}>{t("sortRating")}</option>
            <option value={SortMode.Installs}>{t("sortInstalls")}</option>
            <option value={SortMode.Size}>{t("sortSize")}</option>
          </select>
        </div>

        <div className="filters">
          <div className="metric">
            <b>{results.length}</b>
            <span>{t("visibleApps")}</span>
          </div>
          <div className="metric">
            <b>{avgRating}</b>
            <span>{t("avgRating")}</span>
          </div>
        </div>
      </div>

      <div className="scope-summary" aria-live="polite">
        <div className="summary-row">
          <span>{t("sources")}</span>
          <strong>{activeMarkets.map(marketLabel).join(", ") || t("none")}</strong>
        </div>
      </div>
    </aside>
  );
}
