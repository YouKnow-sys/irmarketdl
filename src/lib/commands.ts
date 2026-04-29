import { invoke } from "@tauri-apps/api/core";
import type {
  AppDetails,
  Abi,
  DownloadLinks,
  DownloadResult,
  Market,
  MarketReadiness,
  PredictionResponse,
  SearchResponse,
  Settings,
} from "./types";

export function getMarketStatus() {
  return invoke<MarketReadiness>("market_status");
}

export function getAvailableAbis() {
  return invoke<Abi[]>("available_abis");
}

export function getDefaultDownloadDir() {
  return invoke<string>("default_download_dir");
}

export function loadAppConfig() {
  return invoke<Settings>("load_app_config");
}

export function saveAppConfig(config: Settings) {
  return invoke<void>("save_app_config", { config });
}

export function regenerateMyketAuth() {
  return invoke<void>("regenerate_myket_auth");
}

export function chooseDownloadDir() {
  return invoke<string | null>("choose_download_dir");
}

export function searchPredictions(query: string, markets: Market[]) {
  return invoke<PredictionResponse>("search_predictions", {
    request: { query, markets },
  });
}

export function searchApps(query: string, markets: Market[], offset: number) {
  return invoke<SearchResponse>("search_apps", {
    request: { query, markets, offset },
  });
}

export function getAppDetails(market: Market, packageName: string) {
  return invoke<AppDetails | null>("get_app_details", {
    request: { market, packageName },
  });
}

export function downloadApp(
  downloadId: string,
  market: Market,
  packageName: string,
  abi: Abi,
  versionCode: number,
  downloadDir: string,
) {
  return invoke<DownloadResult>("download_app", {
    request: {
      market,
      downloadId,
      packageName,
      abi,
      versionCode,
      downloadDir,
    },
  });
}

export function cancelDownload(downloadId: string) {
  return invoke<boolean>("cancel_download", { downloadId });
}

export function getDownloadLinks(
  market: Market,
  packageName: string,
  abi: Abi,
  versionCode: number,
) {
  return invoke<DownloadLinks>("get_download_links", {
    request: {
      market,
      packageName,
      abi,
      versionCode,
    },
  });
}
