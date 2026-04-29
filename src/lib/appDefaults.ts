import { Abi, Language, Market, ReadinessState, SortMode } from "./types";
import type { MarketReadiness, Settings } from "./types";

export const PAGE_SIZE = 24;

export const defaultReadiness: MarketReadiness = {
  [Market.Bazaar]: { state: ReadinessState.Loading },
  [Market.Myket]: { state: ReadinessState.Loading },
};

export const defaultSettings: Settings = {
  language: Language.En,
  downloadDir: "",
  abi: Abi.Arm64V8a,
  markets: [Market.Bazaar, Market.Myket],
  sortMode: SortMode.Relevance,
};
