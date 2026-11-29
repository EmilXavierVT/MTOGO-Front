"use client";
import { localizedContent } from "../../../i18n/content";
import { useLanguage } from "../../../i18n/LanguageProvider";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import RequiredRole from "../../../components/RequiredRole";
import { getOrder } from "../ordersApi";
import LanguageSelector from "../../../components/NavigationLinkBar/LanguageSelector";
import languageStyles from "../../../components/NavigationLinkBar/LanguageSelector.module.css";
import CustomerFeedback from "./CustomerFeedback";
import styles from "./order.module.css";

const money = new Intl.NumberFormat("da-DK", { style: "currency", currency: "DKK" });


function SavedOrder({ orderId }) {
  const { t, language } = useLanguage();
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
  const order = result.order;
  return (
    <section className={styles.card} aria-label={t("order.saved")}>
      <header className={languageStyles.heading}><h1>{t("order.confirmation")}</h1><LanguageSelector /></header>
      <p className={styles.status} role="status">{t(`order.status.${order.status.toLowerCase()}`)}</p>
      <h2>{localizedContent(language, order.restaurant.name, order.restaurant.nameEn)}</h2>
      <p>{order.restaurant.address}</p>
      <p className={styles.note}>{t("order.reference", { id: order.id })}</p>
      <ul className={styles.lines}>
        {order.lines.map((line) => (
          <li key={line.productId}>
            <div><strong>{localizedContent(language, line.productName, line.productNameEn)}</strong><p>{line.quantity} × {money.format(line.unitPrice)}</p></div>
            <span>{money.format(line.lineTotal)}</span>
          </li>
        ))}
      </ul>
      <p className={styles.total}><span>{t("cart.total")}</span><span>{money.format(order.total)}</span></p>
      <h2>{t("checkout.details")}</h2>
      <p>{order.customerName}</p>
      <p>{order.customerPhone}</p>
      <p className={styles.address}>{order.deliveryAddress}</p>
      <p className={styles.note}>{t("order.savedNote")}</p>
      <CustomerFeedback order={order} />
      <Link className={styles.secondaryButton} href="/customer">{t("navigation.restaurants")}</Link>
    </section>
  );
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
