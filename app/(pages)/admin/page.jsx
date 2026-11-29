"use client";
import { useLanguage } from "../../i18n/LanguageProvider";
import LogoutButton from "../../components/LogoutButton";
import RequiredRole from "../../components/RequiredRole";

function AdminPage() {
  const { t } = useLanguage();
  return (
    <RequiredRole role="ADMIN">
      <main>
        <h1>{t("admin.heading")}</h1>

        <LogoutButton />
      </main>
    </RequiredRole>
  );
}

export default AdminPage;
