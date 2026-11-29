"use client";

import { useLanguage } from "../../i18n/LanguageProvider";
import styles from "./LanguageSelector.module.css";

export default function LanguageSelector() {
  const { language, setLanguage, t } = useLanguage();
  return <label className={styles.selector} title={t("language.label")}>
    <span className={styles.label}>{t("language.label")}</span>
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <ellipse cx="12" cy="12" rx="4" ry="9" />
      <path d="M3 12h18" />
    </svg>
    <select value={language} onChange={(event) => setLanguage(event.target.value)}>
      <option value="da">Dansk</option>
      <option value="en">English</option>
    </select>
  </label>;
}
