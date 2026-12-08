"use client";
import { useLanguage } from "../../../i18n/LanguageProvider";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import RequiredRole from "../../../components/RequiredRole";
import { getOrder } from "../ordersApi";
import LanguageSelector from "../../../components/NavigationLinkBar/LanguageSelector";
import languageStyles from "../../../components/NavigationLinkBar/LanguageSelector.module.css";
import OrderReceipt from "./OrderReceipt";
import styles from "./order.module.css";

function SavedOrder({ orderId }) {
  const { t } = useLanguage();
  const [result, setResult] = useState({ order: null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    getOrder(orderId).then(
      (order) => { if (active) setResult({ order, error: null }); },
      (error) => { if (active) setResult({ order: null, error }); },
    );
    return () => { active = false; };
  }, [orderId, attempt]);

  if (result.error) {
    return (
      <section className={styles.card}>
        <header className={languageStyles.heading}><h1>{t("order.confirmation")}</h1><LanguageSelector /></header>
        <p role="alert" className={styles.error}>{result.error.status === 404
          ? t("order.notFound") : t("errors.general")}</p>
        {result.error.status !== 404 && (
          <button type="button" className={styles.secondaryButton} onClick={() => {
            setResult({ order: null, error: null });
            setAttempt((value) => value + 1);
          }}>{t("order.retry")}</button>
        )}
        <Link href="/customer">{t("navigation.restaurants")}</Link>
      </section>
    );
  }

  if (!result.order) return <p role="status">{t("order.loading")}</p>;
  return <OrderReceipt order={result.order} />;
}

export default function OrderConfirmation() {
  const { orderId } = useParams();
  return (
    <RequiredRole role="CUSTOMER">
      <main className={styles.confirmation}>
        <SavedOrder key={orderId} orderId={orderId} />
      </main>
    </RequiredRole>
  );
}
