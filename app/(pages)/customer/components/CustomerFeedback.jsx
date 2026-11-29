"use client";
import ValidatedForm from "../../../components/ValidatedForm";
import { useLanguage } from "../../../i18n/LanguageProvider";

import { useEffect, useRef, useState } from "react";
import { useFeature, useSessionExpiry } from "../../../features/FeatureFlagsProvider";
import { getFeedback, submitFeedback } from "../ordersApi";
import styles from "./order.module.css";

const ratings = [
  ["foodRating", "feedback.food"],
  ["overallExperienceRating", "feedback.overall"],
  ["courierRating", "feedback.courier"],
];

function FeedbackForm({ orderId }) {
  const { t } = useLanguage();
  const expireSession = useSessionExpiry();
  const [result, setResult] = useState({ view: null, error: null });
  const [attempt, setAttempt] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");
  const active = useRef(false);
  const submission = useRef(null);

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      submission.current?.abort();
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let disposed = false;
    getFeedback(orderId, { signal: controller.signal }).then(
      (view) => { if (!disposed) setResult({ view, error: null }); },
      (error) => {
        if (disposed) return;
        if (error.status === 401) expireSession();
        else setResult({ view: null, error });
      },
    );
    return () => { disposed = true; controller.abort(); };
  }, [orderId, attempt, expireSession]);

  function reload() {
    setResult({ view: null, error: null });
    setAttempt((value) => value + 1);
  }

  async function submit(event) {
    event.preventDefault();
    if (submission.current) return;
    const form = new FormData(event.currentTarget);
    const values = Object.fromEntries(ratings.map(([name]) => [name, Number(form.get(name))]));
    if (Object.values(values).some((value) => !Number.isInteger(value) || value < 1 || value > 5)) return;
    const controller = new AbortController();
    submission.current = controller;
    setSubmitting(true);
    setNotice("");
    try {
      const view = await submitFeedback(orderId, values, { signal: controller.signal });
      if (active.current) {
        setResult({ view, error: null });
        setNotice("feedback.saved");
      }
    } catch (error) {
      if (!active.current) return;
      if (error.status === 401) expireSession();
      else if (error.status === 409) {
        setNotice("feedback.conflict");
        reload();
      } else {
        // A failed response can follow a committed write. Read the saved state before offering another submission.
        setResult({ view: null, error });
      }
    } finally {
      submission.current = null;
      if (active.current) setSubmitting(false);
    }
  }

  const error = result.error;
  if (error?.status === 404) return <p role="status" className={styles.note}>{t("feedback.unavailable")}</p>;

  return <section className={styles.feedback} aria-label={t("feedback.label")}>
    <h2>{t("feedback.heading")}</h2>
    {notice && <p role="status">{t(notice)}</p>}
    {error ? <>
      <p role="alert" className={styles.error}>{error.status === 403
        ? t("feedback.forbidden")
        : error.status === 409 ? t("feedback.notReady")
          : t("feedback.failed")}</p>
      {error.status !== 403 && <button type="button" className={styles.secondaryButton} onClick={reload}>{t("feedback.reload")}</button>}
    </> : !result.view ? <p role="status">{t("feedback.loading")}</p> : <>
      <p>{t("feedback.by", { name: result.view.courierName })}</p>
      {result.view.feedback ? <>
        <h3>{t("feedback.yourSaved")}</h3>
        <dl className={styles.ratings}>
          {ratings.map(([name, label]) => <div key={name}>
            <dt>{t(label)}</dt><dd>{result.view.feedback[name]} / 5</dd>
          </div>)}
        </dl>
        <p className={styles.note}>{t("feedback.once")}</p>
      </> : <ValidatedForm onSubmit={submit}>
        <p className={styles.note}>{t("feedback.instructions")}</p>
        <fieldset className={styles.fields} disabled={submitting}>
          <legend className={styles.ratingLegend}>{t("feedback.yours")}</legend>
          {ratings.map(([name, label]) => <div key={name}>
            <label htmlFor={`feedback-${name}`}>{t(label)}{name === "courierRating" ? ` — ${result.view.courierName}` : ""}</label>
            <select id={`feedback-${name}`} name={name} required defaultValue="">
              <option value="" disabled>{t("feedback.choose")}</option>
              {[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </div>)}
          <button className={styles.primaryButton} type="submit">{submitting ? t("feedback.saving") : t("feedback.submit")}</button>
        </fieldset>
      </ValidatedForm>}
    </>}
  </section>;
}

export default function CustomerFeedback({ order }) {
  const enabled = useFeature("customerFeedback");
  return enabled && order.status === "DELIVERED" ? <FeedbackForm key={order.id} orderId={order.id} /> : null;
}
