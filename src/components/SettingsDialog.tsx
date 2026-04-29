import { useEffect, useRef } from "react";
import type { TranslationKey } from "../lib/i18n";
import { Language } from "../lib/types";

interface SettingsDialogProps {
  open: boolean;
  language: Language;
  downloadDir: string;
  onClose: () => void;
  onLanguageChange: (language: Language) => void;
  onChooseDownloadDir: () => void;
  onRegenerateMyket: () => void;
  t: (key: TranslationKey) => string;
}

export function SettingsDialog({
  open,
  language,
  downloadDir,
  onClose,
  onLanguageChange,
  onChooseDownloadDir,
  onRegenerateMyket,
  t,
}: SettingsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog className="settings-dialog" ref={dialogRef} onClose={onClose}>
      <div className="settings-head">
        <h2>{t("settings")}</h2>
        <button className="icon-button" type="button" onClick={onClose} aria-label={t("close")}>
          ×
        </button>
      </div>
      <div className="settings-body">
        <div className="field">
          <label htmlFor="languageSelect">{t("language")}</label>
          <select
            id="languageSelect"
            value={language}
            onChange={(event) => onLanguageChange(event.currentTarget.value as Language)}
          >
            <option value={Language.En}>English</option>
            <option value={Language.Fa}>فارسی</option>
          </select>
        </div>
        <div className="field">
          <label>{t("downloadPath")}</label>
          <div className="path-row">
            <div className="path-value">{downloadDir}</div>
            <button className="secondary-button" type="button" onClick={onChooseDownloadDir}>
              {t("choosePath")}
            </button>
          </div>
        </div>
        <div className="field">
          <label>{t("myketAuth")}</label>
          <button className="secondary-button" type="button" onClick={onRegenerateMyket}>
            {t("regenerateMyket")}
          </button>
        </div>
      </div>
    </dialog>
  );
}
