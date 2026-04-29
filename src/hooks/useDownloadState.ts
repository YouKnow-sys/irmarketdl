import { useEffect, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import { cancelDownload, downloadApp, getDownloadLinks } from "../lib/commands";
import { createDownloadId } from "../lib/ids";
import type { AppDetails, DownloadProgress, DownloadResult, Settings } from "../lib/types";

export function useDownloadState(settings: Settings, details: AppDetails | null) {
  const [progress, setProgress] = useState<DownloadProgress | null>(null);
  const [result, setResult] = useState<DownloadResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [downloadId, setDownloadId] = useState<string | null>(null);

  useEffect(() => {
    const unlisten = listen<DownloadProgress>("download-progress", (event) => {
      setProgress(event.payload);
    });

    return () => {
      void unlisten.then((dispose) => dispose());
    };
  }, []);

  const resetDownload = () => {
    setProgress(null);
    setResult(null);
    setError(null);
    setNotice(null);
  };

  const startDownload = async () => {
    if (!details || !settings.downloadDir) return;

    setIsLoading(true);
    resetDownload();
    const nextDownloadId = createDownloadId();
    setDownloadId(nextDownloadId);

    try {
      const nextResult = await downloadApp(
        nextDownloadId,
        details.market,
        details.packageName,
        settings.abi,
        details.versionCode,
        settings.downloadDir,
      );
      setResult(nextResult);
    } catch (caught) {
      setError(String(caught));
    } finally {
      setIsLoading(false);
      setDownloadId(null);
    }
  };

  const stopDownload = async () => {
    if (!downloadId) return;
    await cancelDownload(downloadId);
    setNotice("Cancel requested.");
  };

  const copyDownloadLinks = async () => {
    if (!details) return;

    setError(null);
    setNotice(null);

    try {
      const response = await getDownloadLinks(
        details.market,
        details.packageName,
        settings.abi,
        details.versionCode,
      );

      if (response.links.length === 0) {
        setError("Download link was not found for this app, ABI, or version.");
        return;
      }

      await navigator.clipboard.writeText(response.links.join("\n"));
      setNotice(`${response.links.length} download link(s) copied.`);
    } catch (caught) {
      setError(String(caught));
    }
  };

  return {
    progress,
    result,
    error,
    notice,
    isLoading,
    resetDownload,
    startDownload,
    stopDownload,
    copyDownloadLinks,
  };
}
