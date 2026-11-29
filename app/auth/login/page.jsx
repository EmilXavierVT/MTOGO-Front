"use client";
import ValidatedForm from "../../components/ValidatedForm";
import { errorKey } from "../../i18n/errors";
import { useLanguage } from "../../i18n/LanguageProvider";
import LanguageSelector from "../../components/NavigationLinkBar/LanguageSelector";
import languageStyles from "../../components/NavigationLinkBar/LanguageSelector.module.css";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { API_BASE } from "../../utils/api";
import { ROLE_HOMEPAGE } from "../../utils/roles";
import styles from "./loginPage.module.css";


function LoginPage() {
  const { t } = useLanguage();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const router = useRouter();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const result = await response.json();

      if (!response.ok) {
        setError(errorKey(result, "errors.invalidCredentials"));
        return;
      }
      const token = result.token ?? result.data?.token;

      if (!token) {
        setError(errorKey(result, "errors.invalidCredentials"));
        return;
      }

      localStorage.removeItem("token");
      sessionStorage.removeItem("token");
      localStorage.removeItem("role");
      sessionStorage.removeItem("role");

      const storage = remember ? localStorage : sessionStorage;

      storage.setItem("token", token);
      storage.setItem("role", result.user.role);

      router.push(ROLE_HOMEPAGE[result.user.role] ?? "/");
    } catch (err) {
      console.error("Login request failed:", err);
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
        <header className={languageStyles.heading}><h2>{t("auth.login")}</h2><LanguageSelector /></header>

        <div>
          <label htmlFor="email">{t("auth.email")}</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="sara@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="password">{t("auth.password")}</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <label className={styles.rememberContainer}>
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
          />{t("auth.remember")}</label>

        {error && <p className={styles.error} role="alert">{t(error)}</p>}

        <button type="submit" disabled={loading}>
          {loading ? t("auth.signingIn") : t("auth.login")}
        </button>
      <p>{t("auth.new")} {" "}<Link href="/auth/register">{t("auth.createCustomer")}</Link>
      </p>
      </ValidatedForm>
      </div>
    </main>
  );
}

export default LoginPage;
