"use client";

import { useEffect, useRef, useState } from "react";
import { useLanguage } from "../../../i18n/LanguageProvider";
import { errorKey } from "../../../i18n/errors";
import { searchAddresses } from "../ordersApi";
import styles from "./order.module.css";

export default function DeliveryAddress({ value, onChange, disabled }) {
  const { t } = useLanguage();
  const input = useRef(null);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  const { query, selected } = value;

  useEffect(() => {
    if (disabled || selected || query.trim().length < 3 || query.trim().length > 73) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      searchAddresses(query, { signal: controller.signal }).then(
        (items) => {
          if (!controller.signal.aborted) setResult({ query, attempt, items, error: null });
        },
        (error) => {
          if (!controller.signal.aborted) setResult({ query, attempt, items: [], error });
        },
      );
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, selected, disabled, attempt]);

  const queryTooLong = !selected && query.trim().length > 73;
  const searching = !selected && !queryTooLong && query.trim().length >= 3;
  const current = result?.query === query && result.attempt === attempt ? result : null;

  function choose(suggestion) {
    onChange({ query: suggestion.label, selected: suggestion.selectable ? suggestion : null });
    input.current?.focus();
  }

  return <div className={styles.addressSearch}>
    <label htmlFor="checkout-address">{t("checkout.address")}</label>
    <input ref={input} id="checkout-address" name="address" type="text" autoComplete="off"
      required maxLength={selected ? 255 : 73} value={query} disabled={disabled} aria-invalid={queryTooLong || undefined}
      aria-describedby={`address-help address-state${queryTooLong ? " address-query-error" : ""}`}
      onChange={(event) => onChange({ query: event.target.value, selected: null })} />
    <p id="address-help" className={styles.note}>{t("address.hint")}</p>
    <div id="address-state" role="status" aria-live="polite">
      {selected && t("address.selected", { address: selected.label })}
      {searching && !current && t("address.searching")}
      {searching && current && !current.error && current.items.length === 0 && t("address.noResults")}
    </div>
    {queryTooLong && <p id="address-query-error" className={styles.error} role="alert">{t("address.queryTooLong")}</p>}
    {searching && current?.error && <div>
      <p className={styles.error} role="alert">{t(errorKey(current.error, "address.lookupUnavailable"))}</p>
      <button type="button" className={styles.secondaryButton} disabled={disabled}
        onClick={() => setAttempt((value) => value + 1)}>{t("address.retry")}</button>
    </div>}
    {searching && current && !current.error && current.items.length > 0 && <>
      <ul className={styles.addressResults} aria-label={t("address.suggestions")}>
        {current.items.map((suggestion) => <li key={suggestion.id}>
          <button type="button" disabled={disabled} onClick={() => choose(suggestion)}>
            {suggestion.label}
            {!suggestion.selectable && <span>{t("address.refine")}</span>}
          </button>
        </li>)}
      </ul>
      {current.items.some((item) => !item.selectable) && <p className={styles.note}>{t("address.moreDetails")}</p>}
    </>}
  </div>;
}
