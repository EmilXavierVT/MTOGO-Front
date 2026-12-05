"use client";

import { useEffect, useState } from "react";
import RequiredRole from "../../components/RequiredRole";
import { localizedContent } from "../../i18n/content";
import { useLanguage } from "../../i18n/LanguageProvider";
import { API_BASE } from "../../utils/api";
import Navbar from "../restaurant-owner/components/Navbar";
import styles from "./admin.module.css";

async function getOrders(cursor, signal) {
  const token = localStorage.getItem("token") || sessionStorage.getItem("token");
  if (!token) throw new Error("Missing session");

  const query = cursor ? `?${new URLSearchParams(cursor)}` : "";
  const response = await fetch(`${API_BASE}/admin/orders${query}`, {
    cache: "no-store",
    headers: { Authorization: `Bearer ${token}` },
    signal,
  });
  if (!response.ok) throw new Error("Could not load orders");

  const page = await response.json();
  if (!Array.isArray(page?.orders)) throw new Error("Invalid orders response");
  return page;
}

function AdminOrders() {
  const { t, language } = useLanguage();
  const [result, setResult] = useState(null);
  const [cursor, setCursor] = useState(null);
  const [refreshCount, setRefreshCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getOrders(cursor, controller.signal)
      .then((page) => {
        if (!controller.signal.aborted) setResult({ page });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ error: true });
      });
    return () => controller.abort();
  }, [cursor, refreshCount]);

  function refresh() {
    setResult(null);
    setRefreshCount((count) => count + 1);
  }

  function showPage(cursor) {
    setResult(null);
    setCursor(cursor);
  }

  const money = new Intl.NumberFormat(language === "da" ? "da-DK" : "en-DK", {
    style: "currency",
    currency: "DKK",
  });
  const page = result?.page;
  const orders = page?.orders;

  return (
    <main className={styles.page}>
      <section className={styles.panel} aria-labelledby="admin-orders-heading">
        <div className={styles.toolbar}>
          <h1 id="admin-orders-heading">{t("admin.orders")}</h1>
          <button type="button" className={styles.refresh} onClick={refresh} disabled={!result}>
            {t("admin.refresh")}
          </button>
        </div>

        {!result && <p className={styles.message} role="status">{t("common.loading")}</p>}
        {result?.error && <p className={styles.message} role="alert">{t("admin.loadError")}</p>}
        {orders?.length === 0 && <p className={styles.message}>{t("admin.empty")}</p>}
        {orders?.length > 0 && (
          <div className={styles.tableScroll} role="region" aria-label={t("admin.orders")} tabIndex={0}>
            <table className={styles.table} aria-labelledby="admin-orders-heading">
              <thead>
                <tr>
                  <th scope="col">{t("admin.restaurant")}</th>
                  <th scope="col">{t("admin.customer")}</th>
                  <th scope="col">{t("admin.total")}</th>
                  <th scope="col">{t("admin.status")}</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => {
                  const statusKey = `admin.status.${order.status}`;
                  const status = t(statusKey);

                  return (
                    <tr key={order.id}>
                      <th scope="row">
                        {localizedContent(language, order.restaurant.name, order.restaurant.nameEn)}
                        <span className={styles.reference} title={order.id}>
                          {t("order.shortReference", { id: order.id.slice(0, 8) })}
                        </span>
                      </th>
                      <td>{order.customerName?.trim() || t("admin.customerUnavailable")}</td>
                      <td className={styles.total}>{money.format(order.total)}</td>
                      <td>
                        <span className={styles.badge} data-status={order.status}>
                          {status === statusKey ? order.status : status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {(page?.previousCursor || page?.nextCursor) && (
          <nav className={styles.pagination} aria-label={t("admin.pagination")}>
            <button type="button" className={styles.refresh} disabled={!page.previousCursor}
              onClick={() => showPage({ before: page.previousCursor })}>
              {t("admin.previousPage")}
            </button>
            <button type="button" className={styles.refresh} disabled={!page.nextCursor}
              onClick={() => showPage({ after: page.nextCursor })}>
              {t("admin.nextPage")}
            </button>
          </nav>
        )}
      </section>
    </main>
  );
}

export default function AdminPage() {
  return (
    <RequiredRole role="ADMIN">
      <Navbar
        navigationLabelKey="admin.heading"
        pageLabelKey="admin.heading"
        pageHref="/admin"
        containerClassName={styles.navigation}
      />
      <AdminOrders />
    </RequiredRole>
  );
}
