// Names and descriptions call this independently; never infer translations.
export function localizedContent(language, danish, english) {
  return language === "en" && typeof english === "string" && english.trim()
    ? english : danish;
}
