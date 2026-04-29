import type { TranslationKey } from "../lib/i18n";
import { Market, ReadinessState } from "../lib/types";
import type { MarketReadiness } from "../lib/types";

interface TopBarProps {
  readiness: MarketReadiness;
  onOpenSettings: () => void;
  t: (key: TranslationKey) => string;
}

function StatusBadge({
  market,
  state,
  label,
  t,
}: {
  market: Market;
  state: MarketReadiness[Market.Bazaar];
  label: string;
  t: (key: TranslationKey) => string;
}) {
  return (
    <div
      className="market-status"
      data-market={market}
      data-state={state.state}
      title={state.message}
    >
      {state.state === ReadinessState.Loading ? (
        <span className="loading-ring" aria-hidden="true" />
      ) : (
        <span className="status-dot" aria-hidden="true" />
      )}
      <span>{label}</span>
      <strong>{state.state === ReadinessState.Error ? t(ReadinessState.Error) : t(state.state)}</strong>
    </div>
  );
}

export function TopBar({ readiness, onOpenSettings, t }: TopBarProps) {
  return (
    <header className="topbar">
      <div className="brand">
        <div className="mark">im</div>
        <div>
          <h1>irmarketdl</h1>
          <p className="subtitle">{t("subtitle")}</p>
        </div>
      </div>
      <div className="top-actions">
        <div className="status-list" aria-live="polite">
          <StatusBadge market={Market.Bazaar} state={readiness[Market.Bazaar]} label="Bazaar" t={t} />
          <StatusBadge market={Market.Myket} state={readiness[Market.Myket]} label="Myket" t={t} />
        </div>
        <button
          className="icon-button"
          type="button"
          onClick={onOpenSettings}
          aria-label={t("openSettings")}
          title={t("settings")}
        >
          ⚙
        </button>
      </div>
    </header>
  );
}
