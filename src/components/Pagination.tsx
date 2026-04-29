import type { TranslationKey } from "../lib/i18n";

interface PaginationProps {
  page: number;
  visibleCount: number;
  hasSearch: boolean;
  isLoading: boolean;
  onPrevious: () => void;
  onNext: () => void;
  t: (key: TranslationKey) => string;
}

export function Pagination({
  page,
  visibleCount,
  hasSearch,
  isLoading,
  onPrevious,
  onNext,
  t,
}: PaginationProps) {
  if (!hasSearch || isLoading) return null;

  return (
    <div className="pagination">
      <button className="secondary-button" type="button" disabled={page === 0} onClick={onPrevious}>
        {t("previous")}
      </button>
      <span>
        {t("page")} {page + 1}
      </span>
      <button
        className="secondary-button"
        type="button"
        disabled={visibleCount === 0}
        onClick={onNext}
      >
        {t("next")}
      </button>
    </div>
  );
}
