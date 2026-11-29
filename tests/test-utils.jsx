import { render as renderComponent, screen } from "@testing-library/react";
import { LanguageProvider } from "../app/i18n/LanguageProvider";
import LanguageSelector from "../app/components/NavigationLinkBar/LanguageSelector";

// Existing English assertions explicitly simulate a saved English preference.
// Pass language: "da" for Danish, or null to exercise the real default.
export function render(ui, { language = "en", withSelector = false, ...options } = {}) {
  if (language === null) localStorage.removeItem("language");
  else localStorage.setItem("language", language);
  function Wrapper({ children }) {
    return <LanguageProvider>
      {withSelector && <LanguageSelector />}
      {children}
    </LanguageProvider>;
  }
  return renderComponent(ui, { wrapper: Wrapper, ...options });
}

export function selectLanguage(user, language) {
  return user.selectOptions(screen.getByRole("combobox", { name: /^(Sprog|Language)$/ }), language);
}
