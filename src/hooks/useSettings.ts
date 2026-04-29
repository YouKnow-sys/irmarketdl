import { useCallback, useEffect, useMemo, useState } from "react";
import {
  getAvailableAbis,
  getDefaultDownloadDir,
  loadAppConfig,
  saveAppConfig,
} from "../lib/commands";
import { defaultSettings } from "../lib/appDefaults";
import { Abi, Market } from "../lib/types";
import type { Settings } from "../lib/types";

export function useSettings(disabledMarkets: Market[]) {
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [configLoaded, setConfigLoaded] = useState(false);
  const [abis, setAbis] = useState<Abi[]>([Abi.Arm64V8a, Abi.ArmeabiV7a]);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((current) => ({ ...current, ...patch }));
  }, []);

  const activeMarkets = useMemo(
    () => settings.markets.filter((market) => !disabledMarkets.includes(market)),
    [disabledMarkets, settings.markets],
  );

  useEffect(() => {
    void loadAppConfig()
      .then((config) => setSettings({ ...defaultSettings, ...config }))
      .finally(() => setConfigLoaded(true));
  }, []);

  useEffect(() => {
    if (!configLoaded) return;
    void saveAppConfig(settings);
  }, [configLoaded, settings]);

  useEffect(() => {
    const enabled = settings.markets.filter((market) => !disabledMarkets.includes(market));
    if (enabled.length === 0) {
      updateSettings({ markets: [Market.Bazaar] });
      return;
    }

    if (enabled.length !== settings.markets.length) {
      updateSettings({ markets: enabled });
    }
  }, [disabledMarkets, settings.markets, updateSettings]);

  useEffect(() => {
    void getAvailableAbis().then((values) => {
      setAbis(values);
      if (!values.includes(settings.abi)) {
        updateSettings({ abi: values[0] ?? Abi.Arm64V8a });
      }
    });

    if (configLoaded && !settings.downloadDir) {
      void getDefaultDownloadDir().then((downloadDir) => updateSettings({ downloadDir }));
    }
  }, [configLoaded, settings.abi, settings.downloadDir, updateSettings]);

  return { settings, abis, activeMarkets, updateSettings };
}
