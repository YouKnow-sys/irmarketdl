import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type { TranslationKey } from "../lib/i18n";
import { formatBytes, formatInstalls, formatPrice, marketLabel } from "../lib/format";
import { Abi, Market } from "../lib/types";
import type { AppDetails, DownloadProgress, DownloadResult } from "../lib/types";

interface DetailPanelProps {
  details: AppDetails | null;
  detailsError: string | null;
  isLoading: boolean;
  isOpen: boolean;
  abi: Abi;
  abis: Abi[];
  downloadDir: string;
  isDownloading: boolean;
  downloadProgress: DownloadProgress | null;
  downloadResult: DownloadResult | null;
  downloadError: string | null;
  downloadNotice: string | null;
  onBack: () => void;
  onAbiChange: (abi: Abi) => void;
  onDownload: () => void;
  onCancelDownload: () => void;
  onCopyLinks: () => void;
  t: (key: TranslationKey) => string;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="detail-stat">
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
}

export function DetailPanel({
  details,
  detailsError,
  isLoading,
  isOpen,
  abi,
  abis,
  downloadDir,
  isDownloading,
  downloadProgress,
  downloadResult,
  downloadError,
  downloadNotice,
  onBack,
  onAbiChange,
  onDownload,
  onCancelDownload,
  onCopyLinks,
  t,
}: DetailPanelProps) {
  const market = details?.market ?? Market.Bazaar;
  const title = details?.name ?? t("details");

  return (
    <>
      <div className={`viewbar ${isOpen ? "visible" : ""}`}>
        <span className="viewbar-title">{title}</span>
        <button className="back-button" type="button" onClick={onBack}>
          {t("back")}
        </button>
      </div>

      <section className={`detail-page ${isOpen ? "visible" : ""}`} data-market={market}>
        {isLoading ? <div className="detail-loading">{t("loadingDetails")}</div> : null}
        {detailsError ? <div className="detail-loading error-text">{detailsError}</div> : null}
        {!isLoading && !detailsError && details ? (
          <DetailContent
            details={details}
            abi={abi}
            abis={abis}
            downloadDir={downloadDir}
            isDownloading={isDownloading}
            downloadProgress={downloadProgress}
            downloadResult={downloadResult}
            downloadError={downloadError}
            downloadNotice={downloadNotice}
            onAbiChange={onAbiChange}
            onDownload={onDownload}
            onCancelDownload={onCancelDownload}
            onCopyLinks={onCopyLinks}
            t={t}
          />
        ) : null}
      </section>
    </>
  );
}

function DetailContent({
  details,
  abi,
  abis,
  downloadDir,
  isDownloading,
  downloadProgress,
  downloadResult,
  downloadError,
  downloadNotice,
  onAbiChange,
  onDownload,
  onCancelDownload,
  onCopyLinks,
  t,
}: {
  details: AppDetails;
  abi: Abi;
  abis: Abi[];
  downloadDir: string;
  isDownloading: boolean;
  downloadProgress: DownloadProgress | null;
  downloadResult: DownloadResult | null;
  downloadError: string | null;
  downloadNotice: string | null;
  onAbiChange: (abi: Abi) => void;
  onDownload: () => void;
  onCancelDownload: () => void;
  onCopyLinks: () => void;
  t: (key: TranslationKey) => string;
}) {
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);
  const descriptionHtml = useMemo(
    () => sanitizeDescriptionHtml(details.description),
    [details.description],
  );

  useEffect(() => {
    document.body.classList.toggle("lightbox-open", previewSrc !== null);
    return () => document.body.classList.remove("lightbox-open");
  }, [previewSrc]);

  return (
    <>
      <div className="detail-hero">
        <img className="detail-icon" src={details.iconUrl} alt={`${details.name} icon`} />
        <div>
          <h2 className="detail-title">{details.name}</h2>
          <p className="package">{details.packageName}</p>
          <div className="meta">
            <span className={`tag market-${details.market}`}>{marketLabel(details.market)}</span>
            <span className="tag">{details.category || t("notAvailable")}</span>
            <span className="tag">{formatInstalls(details.installCount)}</span>
            <span className="tag">{formatPrice(details.price, t("free"))}</span>
          </div>
          <div
            className={`detail-description ${descriptionExpanded ? "expanded" : ""}`}
            dir="auto"
            dangerouslySetInnerHTML={{ __html: descriptionHtml }}
          />
          <button
            className="description-toggle"
            type="button"
            onClick={() => setDescriptionExpanded((expanded) => !expanded)}
          >
            {descriptionExpanded ? t("collapse") : t("expand")}
          </button>
        </div>
      </div>

      <div className="detail-body">
        <section className="detail-section app-info-section">
          <h3>{t("appInfo")}</h3>
          <div className="detail-grid">
            <Stat label={t("rating")} value={details.rating.toFixed(1)} />
            <Stat label={t("installCount")} value={formatInstalls(details.installCount)} />
            <Stat label={t("fileSize")} value={formatBytes(details.fileSize)} />
            <Stat label={t("version")} value={details.versionName || t("notAvailable")} />
            <Stat label={t("versionCode")} value={String(details.versionCode)} />
            <Stat label={t("minimumSdk")} value={t("notAvailable")} />
            <Stat label={t("author")} value={details.author || t("notAvailable")} />
            <Stat label={t("updated")} value={details.lastUpdated || t("notAvailable")} />
          </div>
        </section>

        <section className="detail-section download-panel">
          <h3>{t("download")}</h3>
          <div className="download-card">
            <div className="download-control-grid">
              <div className="field">
                <label htmlFor="abiSelect">{t("abi")}</label>
                <select
                  id="abiSelect"
                  value={abi}
                  onChange={(event) => onAbiChange(event.currentTarget.value as Abi)}
                >
                  {abis.map((value) => (
                    <option value={value} key={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </div>

              <div className="download-actions">
                <button
                  className="primary-button"
                  type="button"
                  onClick={onDownload}
                  disabled={isDownloading || !downloadDir}
                >
                  {isDownloading ? t("downloading") : t("fetchDownload")}
                </button>
                <button
                  className="secondary-button"
                  type="button"
                  onClick={onCopyLinks}
                  disabled={isDownloading}
                >
                  {t("copyLinks")}
                </button>
                {isDownloading ? (
                  <button className="secondary-button danger-button" type="button" onClick={onCancelDownload}>
                    {t("cancel")}
                  </button>
                ) : null}
              </div>
            </div>
            <div className="download-meta">
              <MetaItem label={t("fileSize")} value={formatBytes(details.fileSize)} />
              <MetaItem label={t("versionCode")} value={String(details.versionCode)} />
              <MetaItem label={t("downloadPath")} value={downloadDir || t("notAvailable")} />
              <MetaItem label={t("abi")} value={abi} />
            </div>
            <div className="download-status">
              {downloadError ? (
                <span className="error-text">{downloadError}</span>
              ) : downloadNotice ? (
                downloadNotice
              ) : downloadResult ? (
                `${t("downloadComplete")}: ${downloadResult.files.length} files -> ${
                  downloadResult.outputDir
                }`
              ) : downloadProgress ? (
                `${t("downloading")}: ${downloadProgress.artifact} ${formatBytes(
                  downloadProgress.downloaded,
                )} / ${formatBytes(downloadProgress.total)}`
              ) : (
                `${t("downloadReady")}: ${downloadDir || t("notAvailable")}`
              )}
            </div>
          </div>
        </section>

        <section className="detail-section media-section">
          <h3>{t("media")}</h3>
          {details.screenshots.length > 0 ? (
            <div className="media-strip">
              {details.screenshots.map((screenshot) => (
                <img
                  className="screenshot"
                  src={screenshot.fullSize || screenshot.thumbnail}
                  alt={`${details.name} screenshot`}
                  loading="lazy"
                  key={screenshot.fullSize || screenshot.thumbnail}
                  onClick={() => setPreviewSrc(screenshot.fullSize || screenshot.thumbnail)}
                />
              ))}
            </div>
          ) : (
            <div className="download-status">{t("noScreenshots")}</div>
          )}
        </section>

        <section className="detail-section permission-section">
          <h3>{t("permissions")}</h3>
          {details.permissions.length > 0 ? (
            <ul className="permission-list">
              {details.permissions.map((permission) => (
                <li key={permission}>{permission}</li>
              ))}
            </ul>
          ) : (
            <div className="download-status">{t("noPermissions")}</div>
          )}
        </section>
      </div>
      {previewSrc
        ? createPortal(
            <div className="lightbox" role="presentation" onClick={() => setPreviewSrc(null)}>
              <button
                className="lightbox-close"
                type="button"
                aria-label={t("closePreview")}
                onClick={() => setPreviewSrc(null)}
              >
                ×
              </button>
              <img
                className="lightbox-image"
                src={previewSrc}
                alt={`${details.name} screenshot`}
                onClick={(event) => event.stopPropagation()}
              />
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

function MetaItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="download-meta-item">
      <span>{label}</span>
      <b title={value}>{value}</b>
    </div>
  );
}

function sanitizeDescriptionHtml(value: string) {
  const doc = new DOMParser().parseFromString(value, "text/html");
  const allowedTags = new Set([
    "A",
    "B",
    "BR",
    "DIV",
    "EM",
    "I",
    "LI",
    "OL",
    "P",
    "SPAN",
    "STRONG",
    "UL",
  ]);
  const allowedAttrs = new Set(["href", "title", "target", "rel"]);

  doc.querySelectorAll("script, style, iframe, object, embed").forEach((node) => node.remove());

  doc.body.querySelectorAll("*").forEach((node) => {
    if (!allowedTags.has(node.tagName)) {
      node.replaceWith(...Array.from(node.childNodes));
      return;
    }

    for (const attr of Array.from(node.attributes)) {
      const attrName = attr.name.toLowerCase();
      const attrValue = attr.value.trim().toLowerCase();
      if (
        attrName.startsWith("on") ||
        !allowedAttrs.has(attrName) ||
        attrValue.startsWith("javascript:")
      ) {
        node.removeAttribute(attr.name);
      }
    }

    if (node.tagName === "A") {
      node.setAttribute("target", "_blank");
      node.setAttribute("rel", "noreferrer");
    }
  });

  return doc.body.innerHTML;
}
