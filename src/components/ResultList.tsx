import type { TranslationKey } from "../lib/i18n";
import { formatBytes, formatInstalls, formatPrice, marketLabel } from "../lib/format";
import { Market, ReadinessState } from "../lib/types";
import type { AppSearchItem } from "../lib/types";

interface ResultListProps {
  results: AppSearchItem[];
  hasSearched: boolean;
  isLoading: boolean;
  activeMarkets: Market[];
  onSelect: (item: AppSearchItem) => void;
  t: (key: TranslationKey) => string;
}

export function ResultList({
  results,
  hasSearched,
  isLoading,
  activeMarkets,
  onSelect,
  t,
}: ResultListProps) {
  if (!hasSearched) {
    return (
      <section className="prompt">
        <div>
          <h2 className="prompt-title">{promptTitle(activeMarkets, t)}</h2>
          <p className="prompt-copy">{t("promptCopy")}</p>
        </div>
      </section>
    );
  }

  if (isLoading && results.length === 0) {
    return (
      <div className={`loading-box ${loadingMarketClass(activeMarkets)}`} aria-live="polite">
        <span className="loading-frame" aria-hidden="true" />
        <span>{t(ReadinessState.Loading)}</span>
      </div>
    );
  }

  if (results.length === 0) {
    return <div className="empty">{t("empty")}</div>;
  }

  return (
    <>
      <section className="result-list" aria-live="polite">
        {results.map((item) => (
          <article
            className="result"
            data-market={item.market}
            key={`${item.market}:${item.packageName}:${item.rank}`}
          >
            <img className="icon" src={item.iconUrl} alt="" loading="lazy" />
            <div>
              <h2 className="app-name">{item.name}</h2>
              <p className="package">{item.packageName}</p>
              <div className="meta">
                <span className={`tag market-${item.market}`}>{marketLabel(item.market)}</span>
                <span className="tag">{item.category || t("notAvailable")}</span>
                <span className="tag">{formatInstalls(item.installCount)}</span>
                <span className="tag">{formatBytes(item.fileSize)}</span>
                <span className="tag">{formatPrice(item.price, t("free"))}</span>
              </div>
            </div>
            <div className="actions">
              <div className="rating">{item.rating.toFixed(1)}</div>
              <button className="details" type="button" onClick={() => onSelect(item)}>
                {t("details")}
              </button>
            </div>
          </article>
        ))}
      </section>
      {isLoading ? (
        <div className={`loading-box compact ${loadingMarketClass(activeMarkets)}`} aria-live="polite">
          <span className="loading-frame" aria-hidden="true" />
          <span>{t(ReadinessState.Loading)}</span>
        </div>
      ) : null}
    </>
  );
}

function promptTitle(activeMarkets: Market[], t: (key: TranslationKey) => string) {
  if (activeMarkets.includes(Market.Bazaar) && activeMarkets.includes(Market.Myket)) {
    return t("promptTitleBoth");
  }
  if (activeMarkets.includes(Market.Myket)) return t("promptTitleMyket");
  return t("promptTitleBazaar");
}

function loadingMarketClass(activeMarkets: Market[]) {
  if (activeMarkets.includes(Market.Bazaar) && activeMarkets.includes(Market.Myket)) return "both";
  if (activeMarkets.includes(Market.Myket)) return Market.Myket;
  return Market.Bazaar;
}
