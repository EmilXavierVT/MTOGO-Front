"use client";
import { useLanguage } from "../i18n/LanguageProvider";
import LanguageSelector from "./NavigationLinkBar/LanguageSelector";
import styles from "./NavigationLinkBar/LanguageSelector.module.css";
import { useRouter } from "next/navigation";

function LogoutButton() {
  const { t } = useLanguage();
  const router = useRouter();

  const handleLogout = () => {
    localStorage.removeItem("token");
    sessionStorage.removeItem("token");
    localStorage.removeItem("role");
    sessionStorage.removeItem("role");

    router.replace("/auth/login");
  };

  return (
    <span className={styles.actions}>
      <LanguageSelector />
      <button type="button" onClick={handleLogout}>{t("navigation.logout")}</button>
    </span>
  );
}

export default LogoutButton;
