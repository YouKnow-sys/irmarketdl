import { Market, SortMode } from "./types";
import type { AppSearchItem } from "./types";

export function sortResults(items: AppSearchItem[], sortMode: SortMode, marketOrder: Market[]) {
  const marketRank = (market: Market) => marketOrder.indexOf(market);
  const copy = [...items];

  if (sortMode === SortMode.Rating) return copy.sort((a, b) => b.rating - a.rating);
  if (sortMode === SortMode.Installs) return copy.sort((a, b) => b.installCount - a.installCount);
  if (sortMode === SortMode.Size) return copy.sort(compareBySize);

  return copy.sort((a, b) => {
    if (a.rank !== b.rank) return a.rank - b.rank;
    return marketRank(a.market) - marketRank(b.market);
  });
}

function compareBySize(a: AppSearchItem, b: AppSearchItem) {
  if (a.fileSize == null && b.fileSize == null) return 0;
  if (a.fileSize == null) return 1;
  if (b.fileSize == null) return -1;
  return a.fileSize - b.fileSize;
}
