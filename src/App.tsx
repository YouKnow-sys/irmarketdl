import { useMemo, useState } from "react";
import { ControlsPanel } from "./components/ControlsPanel";
import { DetailPanel } from "./components/DetailPanel";
import { MarketErrors } from "./components/MarketErrors";
import { Pagination } from "./components/Pagination";
import { ResultList } from "./components/ResultList";
import { SearchBox } from "./components/SearchBox";
import { SettingsDialog } from "./components/SettingsDialog";
import { TopBar } from "./components/TopBar";
import { useAppChrome } from "./hooks/useAppChrome";
import { useAppDetails } from "./hooks/useAppDetails";
import { useDownloadState } from "./hooks/useDownloadState";
import { useMarketStatus } from "./hooks/useMarketStatus";
import { useSearchState } from "./hooks/useSearchState";
import { useSettings } from "./hooks/useSettings";
import { chooseDownloadDir } from "./lib/commands";
import { makeTranslator } from "./lib/i18n";
import { Market } from "./lib/types";
import type { AppSearchItem } from "./lib/types";
import "./App.css";

function App() {
  const { readiness, disabledMarkets, regenerateMyket } = useMarketStatus();
  const { settings, abis, activeMarkets, updateSettings } = useSettings(disabledMarkets);
  const t = useMemo(() => makeTranslator(settings.language), [settings.language]);
  const search = useSearchState(activeMarkets, settings.sortMode);
  const details = useAppDetails(t);
  const download = useDownloadState(settings, details.details);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useAppChrome(settings.language, details.selected !== null);

  const handleSearch = async (query: string) => {
    details.clearDetails();
    download.resetDownload();
    await search.runSearch(query);
  };

  const handleSelectApp = async (item: AppSearchItem) => {
    download.resetDownload();
    await details.selectApp(item);
  };

  const toggleMarket = (market: Market) => {
    if (disabledMarkets.includes(market)) return;

    const isEnabling = !settings.markets.includes(market);
    const nextMarkets = settings.markets.includes(market)
      ? settings.markets.filter((value) => value !== market)
      : [...settings.markets, market];

    if (nextMarkets.filter((value) => !disabledMarkets.includes(value)).length === 0) return;

    if (details.selected && !nextMarkets.includes(details.selected.market)) {
      details.clearDetails();
    }

    updateSettings({ markets: nextMarkets });

    if (isEnabling && search.lastSearch) {
      void search.fetchMarketResults(search.lastSearch, search.page, market);
    }
  };

  const pickDownloadDir = async () => {
    const downloadDir = await chooseDownloadDir();
    if (downloadDir) updateSettings({ downloadDir });
  };

  return (
    <div className="shell">
      <TopBar readiness={readiness} onOpenSettings={() => setSettingsOpen(true)} t={t} />

      <div className="workspace">
        <ControlsPanel
          activeMarkets={activeMarkets}
          sortMode={settings.sortMode}
          results={search.visibleResults}
          disabledMarkets={disabledMarkets}
          onToggleMarket={toggleMarket}
          onSortChange={(sortMode) => updateSettings({ sortMode })}
          t={t}
        />

        <main className="main">
          <SearchBox
            query={search.query}
            predictions={search.predictions}
            isLoading={search.isLoading}
            onQueryChange={search.setQuery}
            onSubmit={handleSearch}
            onClear={search.clearQuery}
            t={t}
          />

          <MarketErrors errors={search.visibleErrors} t={t} />

          <DetailPanel
            details={details.details}
            detailsError={details.error}
            isLoading={details.isLoading}
            isOpen={details.selected !== null}
            abi={settings.abi}
            abis={abis}
            downloadDir={settings.downloadDir}
            isDownloading={download.isLoading}
            downloadProgress={download.progress}
            downloadResult={download.result}
            downloadError={download.error}
            downloadNotice={download.notice}
            onBack={details.clearDetails}
            onAbiChange={(abi) => updateSettings({ abi })}
            onDownload={download.startDownload}
            onCancelDownload={download.stopDownload}
            onCopyLinks={download.copyDownloadLinks}
            t={t}
          />

          {details.selected ? null : (
            <>
              <ResultList
                results={search.visibleResults}
                hasSearched={search.lastSearch.length > 0}
                isLoading={search.isLoading}
                activeMarkets={activeMarkets}
                onSelect={handleSelectApp}
                t={t}
              />
              <Pagination
                page={search.page}
                visibleCount={search.visibleResults.length}
                hasSearch={search.lastSearch.length > 0}
                isLoading={search.isLoading}
                onPrevious={() =>
                  void search.runSearchPage(search.lastSearch, Math.max(0, search.page - 1))
                }
                onNext={() => void search.runSearchPage(search.lastSearch, search.page + 1)}
                t={t}
              />
            </>
          )}
        </main>
      </div>

      <SettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        downloadDir={settings.downloadDir}
        language={settings.language}
        onLanguageChange={(language) => updateSettings({ language })}
        onChooseDownloadDir={pickDownloadDir}
        onRegenerateMyket={regenerateMyket}
        t={t}
      />
    </div>
  );
}

export default App;
