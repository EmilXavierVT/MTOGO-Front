"use client";
import { localizedContent } from "../../../i18n/content";
import { useLanguage } from "../../../i18n/LanguageProvider";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useFeature, useSessionExpiry } from "../../../features/FeatureFlagsProvider";
import { listOrders } from "../ordersApi";
import styles from "./order.module.css";

function DeliveredOrders() {
  const { t, language } = useLanguage();
  const expireSession = useSessionExpiry();
  const [result, setResult] = useState({ orders: null, error: null });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let disposed = false;
    listOrders({ signal: controller.signal }).then(
      (orders) => {
        if (!disposed) setResult({ orders: orders.filter((order) => order.status === "DELIVERED"), error: null });
      },
    ).catch((error) => {
      if (disposed) return;
      if (error.status === 401) expireSession();
      else setResult({ orders: null, error });
    });
    return () => { disposed = true; controller.abort(); };
  }, [attempt, expireSession]);

  return <section className={styles.card} aria-label={t("history.delivered")}>
    <h2>{t("history.heading")}</h2>
    {result.error ? <>
      <p role="alert">{t("history.failed")}</p>
      <button type="button" className={styles.secondaryButton} onClick={() => {
        setResult({ orders: null, error: null });
        setAttempt((value) => value + 1);
      }}>{t("history.reload")}</button>
    </> : result.orders === null ? <p role="status">{t("history.loading")}</p>
      : result.orders.length === 0 ? <p>{t("history.empty")}</p>
        : <ul className={styles.lines}>{result.orders.map((order) => <li key={order.id}>
          <div><strong>{localizedContent(language, order.restaurant.name, order.restaurant.nameEn)}</strong><p className={styles.note}>
            {t("order.shortReference", { id: order.id })}
          </p></div>
          <Link href={`/customer/orders/${encodeURIComponent(order.id)}`}>{t("history.feedback")}</Link>
        </li>)}</ul>}
  </section>;
}

export default function FeedbackOrders() {
  const enabled = useFeature("customerFeedback");
  return enabled ? <DeliveredOrders /> : null;
}
