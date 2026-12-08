"use client";
import ValidatedForm from "../../../components/ValidatedForm";
import { errorKey } from "../../../i18n/errors";
import { localizedContent } from "../../../i18n/content";
import { useLanguage } from "../../../i18n/LanguageProvider";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { checkout } from "../ordersApi";
import styles from "./order.module.css";
import DeliveryAddress from "./DeliveryAddress";

const money = new Intl.NumberFormat("da-DK", { style: "currency", currency: "DKK" });
const unitOre = (item) => Math.round(Number(item.dish.priceDkkInclVat) * 100);

export default function Checkout({ cart, restaurant, onCartChange, onBack, onComplete, guest = false }) {
  const { t, language } = useLanguage();
  const router = useRouter();
  const inFlight = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [requiresAcceptance, setRequiresAcceptance] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [unavailableId, setUnavailableId] = useState(null);
  const [signInRequired, setSignInRequired] = useState(false);
  const [address, setAddress] = useState({ query: "", selected: null });
  const total = cart.reduce((sum, item) => sum + unitOre(item) * item.quantity, 0) / 100;

  function removeItem(productId) {
    onCartChange(cart.filter((item) => item.dish.id !== productId));
    if (productId === unavailableId) setUnavailableId(null);
    setAccepted(false);
    setError("");
  }

  function showCheckoutError(failure) {
    if (failure.code === "PRICE_CHANGED") {
      const prices = new Map(failure.products.map((item) => [item.productId, item]));
      onCartChange(cart.map((item) => {
        const price = prices.get(item.dish.id);
        if (!price) return item;
        return { ...item, dish: { ...item.dish,
          priceDkkInclVat: price.unitPrice } };
      }));
      setRequiresAcceptance(true);
      setAccepted(false);
      setError("checkout.priceChanged");
    } else if (failure.code === "PRODUCT_UNAVAILABLE") {
      setUnavailableId(failure.productId);
      setError("checkout.productUnavailable");
    } else if (failure.status === 402) {
      setError("checkout.declined");
    } else if (failure.status === 401 || failure.status === 403) {
      setSignInRequired(true);
      setError("checkout.signIn");
    } else if (failure.code === "ADDRESS_INVALID") {
      setAddress((value) => ({ ...value, selected: null }));
      setError("address.invalid");
    } else {
      setError(errorKey(failure));
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (inFlight.current || !cart.length || unavailableId || signInRequired || !address.selected
      || (requiresAcceptance && !accepted)) return;
    const data = new FormData(event.currentTarget);
    const phone = data.get("phone").trim();
    if (guest && !/^\+?[0-9]{7,15}$/.test(phone.replace(/[ ()-]/g, ""))) {
      setError("checkout.invalidPhone");
      return;
    }
    inFlight.current = true;
    setSubmitting(true);
    setError("");
    let order;
    try {
      order = await checkout({
        restaurantId: cart[0].restaurantId,
        products: cart.map((item) => ({ productId: item.dish.id, quantity: item.quantity })),
        name: data.get("name").trim(),
        phone,
        ...(guest ? { email: data.get("email").trim() } : {}),
        addressId: address.selected.id,
        acceptedTotal: total,
        simulatedPaymentResult: data.get("paymentResult"),
      });
    } catch (failure) {
      showCheckoutError(failure);
      inFlight.current = false;
      setSubmitting(false);
      return;
    }
    onComplete(order);
    if (!guest) router.push(`/customer/orders/${encodeURIComponent(order.id)}`);
  }

  return (
    <section className={styles.checkout} aria-label={t("checkout.heading")}>
      <button type="button" className={styles.secondaryButton} onClick={onBack} disabled={submitting}>{t("checkout.back")}</button>
      <h2>{t("checkout.heading")}</h2>
      <p className={styles.restaurant}>{localizedContent(language, restaurant?.name, restaurant?.nameEn) || restaurant?.address}</p>
      <div className={styles.layout}>
        <section className={styles.card} aria-label={t("checkout.summary")}>
          <h3>{t("checkout.yourOrder")}</h3>
          {cart.length === 0 && <p>{t("checkout.empty")}</p>}
          <ul className={styles.lines}>
            {cart.map((item) => (
              <li key={item.dish.id}>
                <div>
                  <strong>{localizedContent(language, item.dish.nameDa, item.dish.nameEn)}</strong>
                  <p>{item.quantity} × {money.format(item.dish.priceDkkInclVat)}</p>
                  {item.dish.id === unavailableId && <p className={styles.unavailable}>{t("checkout.unavailable")}</p>}
                  <button type="button" className={styles.removeButton} disabled={submitting}
                    onClick={() => removeItem(item.dish.id)} aria-label={t("cart.removeNamed", { name: localizedContent(language, item.dish.nameDa, item.dish.nameEn) })}>{t("cart.remove")}</button>
                </div>
                <span>{money.format(unitOre(item) * item.quantity / 100)}</span>
              </li>
            ))}
          </ul>
          <p className={styles.total}><span>{t("cart.total")}</span><span>{money.format(total)}</span></p>
        </section>

        <ValidatedForm className={styles.card} aria-label={t("checkout.deliveryPayment")} onSubmit={submit}>
          <h3>{t("checkout.details")}</h3>
          {guest && <p className={styles.note}>{t("checkout.guestNote")}</p>}
          <fieldset disabled={submitting} className={styles.fields}>
            <label htmlFor="checkout-name">{t("common.name")}</label>
            <input id="checkout-name" name="name" autoComplete="name" required maxLength={255} pattern=".*\S.*" />
            {guest && <>
              <label htmlFor="checkout-email">{t("auth.email")}</label>
              <input id="checkout-email" name="email" type="email" autoComplete="email" required maxLength={255}
                pattern={"[^\\s@]+@[^\\s@]+\\.[^\\s@]+"} />
            </>}
            <label htmlFor="checkout-phone">{t("checkout.phone")}</label>
            <input id="checkout-phone" name="phone" type="tel" autoComplete="tel" required maxLength={255} pattern=".*\S.*" />
            <DeliveryAddress value={address} onChange={setAddress} disabled={submitting} />
            <label htmlFor="checkout-payment">{t("checkout.simulation")}</label>
            <select id="checkout-payment" name="paymentResult" defaultValue="APPROVED">
              <option value="APPROVED">{t("checkout.approve")}</option>
              <option value="DECLINED">{t("checkout.decline")}</option>
            </select>
            <p className={styles.note}>{t("checkout.note")}</p>
            {requiresAcceptance && (
              <label className={styles.acceptance}>
                <input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} />
                {t("checkout.acceptTotal", { total: money.format(total) })}
              </label>
            )}
          </fieldset>
          {error && <p className={styles.error} role="alert">{t(error, { name: localizedContent(language, cart.find(item => item.dish.id === unavailableId)?.dish.nameDa, cart.find(item => item.dish.id === unavailableId)?.dish.nameEn) || t("dish.unnamed") })}</p>}
          {signInRequired && <Link href="/auth/login">{t("auth.signInAgain")}</Link>}
          <button className={styles.primaryButton} type="submit"
            disabled={submitting || !cart.length || Boolean(unavailableId) || signInRequired || !address.selected
              || (requiresAcceptance && !accepted)}>
            {submitting ? t("checkout.placing") : t("checkout.pay", { total: money.format(total) })}
          </button>
        </ValidatedForm>
      </div>
    </section>
  );
}
