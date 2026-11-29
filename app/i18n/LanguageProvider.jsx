"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { dictionaries } from "./dictionaries";

/** @typedef {{ language: string, setLanguage: (value: string) => void, t: (key: string, parameters?: Record<string, unknown>) => string }} LanguageValue */
/** @type {import("react").Context<LanguageValue | null>} */
const LanguageContext = createContext(null);
const isLanguage = (value) => value === "da" || value === "en";
const storageKey = "language";

export function LanguageProvider({ children }) {
  const [language, updateLanguage] = useState("da");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      // Restore after hydration while keeping the server default Danish.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (isLanguage(saved)) updateLanguage(saved);
    } catch {
      // Storage can be unavailable in private or restricted browsers.
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  function setLanguage(value) {
    if (!isLanguage(value)) return;
    updateLanguage(value);
    try {
      localStorage.setItem(storageKey, value);
    } catch {
      // The current session can still change language without storage.
    }
  }

  function t(key, parameters = {}) {
    const entry = dictionaries[language]?.[key];
    const sentence = typeof entry === "string" && entry.trim()
      ? entry : dictionaries.da[key] ?? key;
    return sentence.replace(/\{(\w+)\}/g, (placeholder, name) =>
      Object.hasOwn(parameters, name) ? String(parameters[name]) : placeholder);
  }

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === null) throw new Error("useLanguage must be used inside LanguageProvider");
  return context;
}
