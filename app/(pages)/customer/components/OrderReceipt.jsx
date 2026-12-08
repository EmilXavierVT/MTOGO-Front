"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { localizedContent } from "../../../i18n/content";
import { useLanguage } from "../../../i18n/LanguageProvider";
import LanguageSelector from "../../../components/NavigationLinkBar/LanguageSelector";
import languageStyles from "../../../components/NavigationLinkBar/LanguageSelector.module.css";
import CustomerFeedback from "./CustomerFeedback";
import styles from "./order.module.css";

const money = new Intl.NumberFormat("da-DK", { style: "currency", currency: "DKK" });

export default function OrderReceipt({ order, guest = false, onBack }) {
  const { t, language } = useLanguage();
  const heading = useRef(null);
  useEffect(() => {
    if (guest) heading.current?.focus();
  }, [guest, order.id]);

  return <section className={`${styles.card} ${styles.receipt}`} aria-label={t("order.saved")}>
    <header className={languageStyles.heading}>
      <h1 ref={heading} tabIndex={-1}>{t("order.confirmation")}</h1>
      {!guest && <LanguageSelector />}
    </header>
    <p className={styles.status} role="status">{t(`order.status.${order.status.toLowerCase()}`)}</p>
    <h2>{localizedContent(language, order.restaurant.name, order.restaurant.nameEn)}</h2>
    <p>{order.restaurant.address}</p>
    <p className={styles.note}>{t("order.reference", { id: order.id })}</p>
    <ul className={styles.lines}>
      {order.lines.map((line) => <li key={line.productId}>
        <div><strong>{localizedContent(language, line.productName, line.productNameEn)}</strong>
          <p>{line.quantity} × {money.format(line.unitPrice)}</p></div>
        <span>{money.format(line.lineTotal)}</span>
      </li>)}
    </ul>
    <p className={styles.total}><span>{t("cart.total")}</span><span>{money.format(order.total)}</span></p>
    <h2>{t("checkout.details")}</h2>
    <p>{order.customerName}</p>
    <p>{order.customerPhone}</p>
    <p className={styles.address}>{order.deliveryAddress}</p>
    <p className={styles.note}>{t(guest ? "order.guestNote" : "order.savedNote")}</p>
    {!guest && <CustomerFeedback order={order} />}
    {onBack ? <button type="button" className={styles.secondaryButton} onClick={onBack}>{t("navigation.restaurants")}</button>
      : <Link className={styles.secondaryButton} href="/customer">{t("navigation.restaurants")}</Link>}
  </section>;
}
