"use client";
import { useLanguage } from "../../i18n/LanguageProvider";
import Link from "next/link";
import LogoutButton from "../../components/LogoutButton";
import RequiredRole from "../../components/RequiredRole";
import LanguageSelector from "../../components/NavigationLinkBar/LanguageSelector";
import languageStyles from "../../components/NavigationLinkBar/LanguageSelector.module.css";
import DisplayRestaurant from "./components/DisplayRestaurant";
import FeedbackOrders from "./components/FeedbackOrders";
import styles from "./customer.module.css";

function CustomerPage() {
  const { t } = useLanguage();
  return (
    <RequiredRole role="CUSTOMER" allowGuest>
      {({ guest }) => <>
      <header className={styles.navbar}>
        <nav className={styles.navigation} aria-label={t("navigation.customer")}>
          <Link className={styles.brand} href="/">
            <svg viewBox="0 0 64 64" aria-hidden="true"><path d="M18 46 46 18M18 18h28v28" /></svg>
            <span>MTOGO</span>
          </Link>
          <Link className={styles.navigationLink} href="/customer" aria-current="page">
            {t("restaurant.heading")}
          </Link>
          <div className={styles.logout}>{guest ? <span className={languageStyles.actions}>
            <LanguageSelector />
            <Link className={styles.navigationLink} href="/auth/login">{t("auth.signIn")}</Link>
          </span> : <LogoutButton />}</div>
        </nav>
      </header>
      <main className={styles.page}>
        <DisplayRestaurant guest={guest} />
        {!guest && <FeedbackOrders />}
      </main>
      </>}
    </RequiredRole>
  );
}

export default CustomerPage;
