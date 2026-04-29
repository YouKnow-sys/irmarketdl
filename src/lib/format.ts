import { Market } from "./types";

export function formatInstalls(value: number) {
  if (value >= 1_000_000) {
    const fixed = value >= 10_000_000 ? 0 : 1;
    return `${(value / 1_000_000).toFixed(fixed)}M installs`;
  }

  if (value >= 1_000) {
    return `${Math.round(value / 1_000)}K installs`;
  }

  return `${value} installs`;
}

export function formatBytes(value: number | null | undefined) {
  if (!value) return "N/A";

  const units = ["B", "KB", "MB", "GB"];
  let size = value;
  let unit = 0;

  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit += 1;
  }

  return `${size.toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`;
}

export function formatPrice(value: number | null | undefined, freeLabel: string) {
  if (!value) return freeLabel;
  return new Intl.NumberFormat("en-US").format(value);
}

export function marketLabel(market: Market) {
  return market === Market.Bazaar ? "Bazaar" : "Myket";
}
