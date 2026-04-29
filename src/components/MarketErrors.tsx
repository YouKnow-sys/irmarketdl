import type { TranslationKey } from "../lib/i18n";
import type { MarketErrorDto } from "../lib/types";

interface MarketErrorsProps {
  errors: MarketErrorDto[];
  t: (key: TranslationKey) => string;
}

export function MarketErrors({ errors, t }: MarketErrorsProps) {
  if (errors.length === 0) return null;

  return (
    <div className="error-banner">
      <strong>{t("marketError")}</strong>
      {errors.map((error) => (
        <span key={`${error.market}:${error.message}`}>
          {error.market}: {error.message}
        </span>
      ))}
    </div>
  );
}
