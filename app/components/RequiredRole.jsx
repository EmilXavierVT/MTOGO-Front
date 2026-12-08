"use client";
import { useLanguage } from "../i18n/LanguageProvider";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { API_BASE } from "../utils/api";
import { ROLE_HOMEPAGE } from "../utils/roles";
import { FeatureFlagsProvider } from "../features/FeatureFlagsProvider";

function clearSession() {
  localStorage.removeItem("token");
  sessionStorage.removeItem("token");
  localStorage.removeItem("role");
  sessionStorage.removeItem("role");
}

function RequiredRole({ role, children, allowGuest = false }) {
  const { t } = useLanguage();
  const [session, setSession] = useState(null);
  const router = useRouter();
  const guestAllowed = allowGuest && role === "CUSTOMER";

  const expireSession = useCallback(() => {
    clearSession();
    if (guestAllowed) setSession({ token: null, role });
    else {
      setSession(null);
      router.replace("/auth/login");
    }
  }, [router, role, guestAllowed]);

  useEffect(() => {
    let disposed = false;
    const checkSession = async () => {
      const token =
        localStorage.getItem("token") || sessionStorage.getItem("token");
      if (!token) {
        if (guestAllowed) setSession({ token: null, role });
        else router.replace("/auth/login");
        return;
      }

      try {
        const response = await fetch(`${API_BASE}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (disposed) return;

        if (response.status === 401) {
          expireSession();
          return;
        }

        if (!response.ok) throw new Error("Could not verify the session");

        const user = await response.json();
        if (disposed) return;

        if (user.role !== role) {
          router.replace(ROLE_HOMEPAGE[user.role] ?? "/");
          return;
        }

        setSession({ token, role: user.role });
      } catch {
        if (!disposed) router.replace("/auth/login");
      }
    };

    checkSession();
    return () => { disposed = true; };
  }, [role, router, expireSession, guestAllowed]);

  if (session?.role !== role || (!session.token && !guestAllowed)) return <p>{t("common.loading")}</p>;
  const content = typeof children === "function" ? children({ guest: !session.token }) : children;
  if (!session.token) return content;
  return <FeatureFlagsProvider token={session.token} onUnauthorized={expireSession}>
    {content}
  </FeatureFlagsProvider>;
}

export default RequiredRole;
