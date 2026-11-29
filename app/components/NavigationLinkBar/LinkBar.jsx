"use client";
import { useLanguage } from "../../i18n/LanguageProvider";
import LanguageSelector from "./LanguageSelector";
import Link from "next/link";

function LinkBar() {
  const { t } = useLanguage();
  return (
    <nav>
      <LanguageSelector />
      <div>
        <Link href="/auth/register">{t("auth.register")}</Link>
      </div>

      <div>
        <Link href="/auth/login">{t("auth.signIn")}</Link>
      </div>
    </nav>
  );
}

export default LinkBar;
