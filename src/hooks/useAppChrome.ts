import { useEffect } from "react";
import { Language } from "../lib/types";

export function useAppChrome(language: Language, detailOpen: boolean) {
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === Language.Fa ? "rtl" : "ltr";
    document.body.classList.toggle("detail-open", detailOpen);
  }, [detailOpen, language]);

  useEffect(() => {
    const disableContextMenu = (event: MouseEvent) => event.preventDefault();
    document.addEventListener("contextmenu", disableContextMenu);
    return () => document.removeEventListener("contextmenu", disableContextMenu);
  }, []);
}
