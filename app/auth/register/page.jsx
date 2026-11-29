"use client";
import ValidatedForm from "../../components/ValidatedForm";
import { errorKey } from "../../i18n/errors";
import { useLanguage } from "../../i18n/LanguageProvider";
import LanguageSelector from "../../components/NavigationLinkBar/LanguageSelector";
import languageStyles from "../../components/NavigationLinkBar/LanguageSelector.module.css";
import { useState } from "react";
import Link from "next/link";
import { API_BASE } from "../../utils/api";
import styles from "./registerPage.module.css";

function RegisterPage() {
  const { t } = useLanguage();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      if (!response.ok) {
        let details = {};
        try { details = await response.json(); } catch { /* Use general error. */ }
        setError(errorKey(details));
        return;
      }

      setSuccess("auth.created");
      setForm({
        name: "",
        email: "",
        password: "",
      });
    } catch {
      setError("errors.connectionFailed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className={styles.page}>
      <div className={styles.leftContainer}>
        <div className={styles.smallIconTextContainer}>
          <svg viewBox="0 0 64 64" aria-hidden="true"><path d="M18 46 46 18M18 18h28v28" /></svg>
          <span>MTOGO</span>
        </div>
        <div className={styles.largeIconTextContainer}>
          <svg viewBox="0 0 64 64" aria-hidden="true"><path d="M18 46 46 18M18 18h28v28" /></svg>
          <h1>{t("home.heading")}</h1>
        </div>
      </div>

      <div className={styles.rightContainer}>
      <ValidatedForm className={styles.credentialsContainer} onSubmit={handleSubmit}>
        <header className={languageStyles.heading}><h2>{t("auth.createCustomer")}</h2><LanguageSelector /></header>
        <p>{t("auth.registerIntro")}</p>

        <div>
          <label htmlFor="name">{t("auth.fullName")}</label>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder={t("auth.namePlaceholder")}
            value={form.name}
            onChange={handleChange}
            required
          />
        </div>

        <div>
          <label htmlFor="email">{t("auth.email")}</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="navn@eksempel.dk"
            value={form.email}
            onChange={handleChange}
            required
          />
        </div>

        <div>
          <label htmlFor="password">{t("auth.password")}</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder={t("auth.passwordPlaceholder")}
            value={form.password}
            onChange={handleChange}
            required
          />
        </div>

        {error && <p className={styles.error} role="alert">{t(error)}</p>}
        {success && <p className={styles.success} role="status">{t(success)}</p>}

        <button type="submit" disabled={loading}>
          {loading ? t("auth.creating") : t("auth.createAccount")}
        </button>
        <p>{t("auth.existing")} {" "}<Link href="/auth/login">{t("auth.login")}</Link></p>
      </ValidatedForm>
      </div>
    </main>
  );
}

export default RegisterPage;
