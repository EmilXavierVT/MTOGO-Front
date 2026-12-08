"use client";
import { useLanguage } from "./i18n/LanguageProvider";
import LanguageSelector from "./components/NavigationLinkBar/LanguageSelector";
import Link from "next/link";
import styles from "./page.module.css";

export default function Home() {
  const { t } = useLanguage();
  return (

    <main className={styles.page}>
      <div className={styles.leftContainer}>
        <div className={styles.smallIconTextContainer}>
          <svg viewBox="0 0 64 64" aria-hidden="true"><path d="M18 46 46 18M18 18h28v28" /></svg>
          <span>MTOGO</span>
        </div>
        <div className={styles.largeIconTextContainer}>
          <svg viewBox="0 0 64 64" aria-hidden="true"><path d="M18 46 46 18M18 18h28v28" /></svg>
          <h1>{t("home.heading")}</h1>
        </div>
      </div> 

      <div className={styles.rightContainer}>
        <div className={styles.credentialsContainer}>
          <LanguageSelector />
          <Link className={styles.guestOrder} href="/customer">{t("home.orderAsGuest")}</Link>
          <Link href="/auth/login">{t("auth.signIn")}</Link>
          <Link href="/auth/register">{t("auth.register")}</Link>
        </div>
      </div>
    </main>
   
 
  );
}
