"use client";
import { localizedContent } from "../../i18n/content";
import { errorKey } from "../../i18n/errors";
import { useLanguage } from "../../i18n/LanguageProvider";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import LogoutButton from "../../components/LogoutButton";
import RequiredRole from "../../components/RequiredRole";
import { getDeliveryOverview, updateDelivery } from "./api";
import styles from "./courier.module.css";

function expireSession(error, router) {
  if (error.status !== 401) return false;
  for (const storage of [localStorage, sessionStorage]) {
    storage.removeItem("token");
    storage.removeItem("role");
  }
  router.replace("/auth/login");
  return true;
}

function CourierDashboard() {
  const { t, language } = useLanguage();
  const router = useRouter();
  const [overview, setOverview] = useState(null);
  const [busy, setBusy] = useState("loading");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;
    getDeliveryOverview()
      .then((data) => { if (!cancelled) setOverview(data); })
      .catch((failure) => {
        if (!cancelled && !expireSession(failure, router)) setError(errorKey(failure));
      })
      .finally(() => { if (!cancelled) setBusy(""); });
    return () => { cancelled = true; };
  }, [router]);

  async function refresh() {
    if (busy) return;
    setBusy("refresh");
    setError("");
    setNotice("");
    setOverview(null);
    try {
      setOverview(await getDeliveryOverview());
    } catch (failure) {
      if (!expireSession(failure, router)) setError(errorKey(failure));
    } finally {
      setBusy("");
    }
  }

  async function act(orderId, action) {
    if (busy) return;
    setBusy(action);
    setError("");
    setNotice("");
    try {
      try {
        await updateDelivery(orderId, action);
        setNotice({
          accept: "courier.accepted",
          pickup: "courier.pickedUp",
          delivered: "courier.delivered",
        }[action]);
      } catch (failure) {
        setOverview(null);
        if (expireSession(failure, router)) return;
        setError(errorKey(failure));
      }
      // Even a failed request may have reached the server. Read before allowing another action.
      setOverview(null);
      try {
        setOverview(await getDeliveryOverview());
      } catch (failure) {
        if (!expireSession(failure, router)) {
          setError("courier.refreshFailed");
        }
      }
    } finally {
      setBusy("");
    }
  }

  const active = overview?.active;

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <header className={styles.header}>
          <div>
            <p className={styles.eyebrow}>{t("courier.brand")}</p>
            <h1>{t("courier.heading")}</h1>
            <p className={styles.description}>{t("courier.intro")}</p>
          </div>
          <div className={styles.logout}><LogoutButton /></div>
        </header>

        <div className={styles.toolbar}>
          <p>{t("courier.one")}</p>
          <button type="button" className={styles.secondary} onClick={refresh} disabled={Boolean(busy)}>{t("courier.refresh")}</button>
        </div>
        {error && <p role="alert" className={styles.error}>{t(error)}</p>}
        {notice && <p role="status" className={styles.notice}>{t(notice)}</p>}
        {busy && <p role="status">{busy === "loading" || busy === "refresh" ? t("courier.loading") : t("courier.updating")}</p>}

        {overview && <div className={styles.columns} aria-busy={Boolean(busy)}>
          <section aria-labelledby="active-heading" className={styles.section}>
            <h2 id="active-heading">{t("courier.active")}</h2>
            {active ? <article className={styles.activeCard}>
              <p className={styles.badge}>{active.status === "CLAIMED" ? t("courier.ready") : t("courier.onWay")}</p>
              <h3>{t("order.shortReference", { id: active.orderId.slice(0, 8) })}</h3>
              <div className={styles.stop}>
                <p className={styles.label}>{t("courier.pickup")}</p>
                <p className={styles.name}>{localizedContent(language, active.restaurant.name, active.restaurant.nameEn)}</p>
                <p>{active.restaurant.address}</p>
              </div>
              <div className={styles.stop}>
                <p className={styles.label}>{t("courier.dropoff")}</p>
                <p className={styles.name}>{active.customerName}</p>
                <p>{active.deliveryAddress}</p>
                <a href={`tel:${active.customerPhone}`}>{active.customerPhone}</a>
              </div>
              {active.status === "CLAIMED" && <button type="button" className={styles.primary}
                onClick={() => act(active.orderId, "pickup")} disabled={Boolean(busy)}>{t("courier.markPickup")}</button>}
              {active.status === "UNDER_DELIVERY" && <button type="button" className={styles.primary}
                onClick={() => act(active.orderId, "delivered")} disabled={Boolean(busy)}>{t("courier.markDelivered")}</button>}
            </article> : <div className={styles.empty}>
              <h3>{t("courier.next")}</h3>
              <p>{t("courier.choose")}</p>
            </div>}
          </section>

          <section aria-labelledby="available-heading" className={styles.section}>
            <h2 id="available-heading">{t("courier.available")} {" "}<span className={styles.count}>{overview.available.length}</span></h2>
            {active && <p className={styles.description}>{t("courier.finish")}</p>}
            {overview.available.length === 0 ? <div className={styles.empty}>
              <h3>{t("courier.none")}</h3>
              <p>{t("courier.check")}</p>
            </div> : <ul className={styles.orders}>
              {overview.available.map((order) => <li key={order.orderId} className={styles.orderCard}>
                <p className={styles.label}>{t("courier.orderReady", { id: order.orderId.slice(0, 8) })}</p>
                <h3>{localizedContent(language, order.restaurant.name, order.restaurant.nameEn)}</h3>
                <p>{order.restaurant.address}</p>
                <button type="button" className={styles.primary} aria-label={t("courier.acceptNamed", { id: order.orderId.slice(0, 8) })}
                  disabled={Boolean(busy) || Boolean(active)} onClick={() => act(order.orderId, "accept")}>{t("courier.accept")}</button>
              </li>)}
            </ul>}
          </section>
        </div>}
      </div>
    </main>
  );
}

function CourierPage() {
  return (
    <RequiredRole role="COURIER">
      <CourierDashboard />
    </RequiredRole>
  );
}

export default CourierPage;
