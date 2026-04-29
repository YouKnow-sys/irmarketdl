import { useState } from "react";
import { getAppDetails } from "../lib/commands";
import type { TranslationKey } from "../lib/i18n";
import type { AppDetails, AppSearchItem } from "../lib/types";

export function useAppDetails(t: (key: TranslationKey) => string) {
  const [selected, setSelected] = useState<AppSearchItem | null>(null);
  const [details, setDetails] = useState<AppDetails | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearDetails = () => {
    setSelected(null);
    setDetails(null);
    setError(null);
  };

  const selectApp = async (item: AppSearchItem) => {
    setSelected(item);
    setDetails(null);
    setError(null);
    setIsLoading(true);

    try {
      const info = await getAppDetails(item.market, item.packageName);
      if (!info) {
        setError(t("notAvailable"));
      } else {
        setDetails(info);
      }
    } catch (caught) {
      setError(String(caught));
    } finally {
      setIsLoading(false);
    }
  };

  return {
    selected,
    details,
    isLoading,
    error,
    clearDetails,
    selectApp,
  };
}
