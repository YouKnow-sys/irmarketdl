import { useEffect, useMemo, useState } from "react";
import { getMarketStatus, regenerateMyketAuth } from "../lib/commands";
import { defaultReadiness } from "../lib/appDefaults";
import { Market, ReadinessState } from "../lib/types";
import type { MarketReadiness } from "../lib/types";

export function useMarketStatus() {
  const [readiness, setReadiness] = useState<MarketReadiness>(defaultReadiness);
  const disabledMarkets = useMemo<Market[]>(
    () => (readiness[Market.Myket].state === ReadinessState.Error ? [Market.Myket] : []),
    [readiness[Market.Myket].state],
  );

  useEffect(() => {
    let active = true;

    async function refreshStatus() {
      try {
        const next = await getMarketStatus();
        if (active) setReadiness(next);
      } catch {
        if (active) setReadiness(defaultReadiness);
      }
    }

    void refreshStatus();
    const id = window.setInterval(refreshStatus, 1600);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, []);

  const regenerateMyket = async () => {
    await regenerateMyketAuth();
    setReadiness((current) => ({ ...current, [Market.Myket]: { state: ReadinessState.Loading } }));
  };

  return { readiness, disabledMarkets, regenerateMyket };
}
