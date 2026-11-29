"use client";
import { useLanguage } from "../../../../i18n/LanguageProvider";
import { Suspense } from "react";
import OrderConfirmation from "../../components/OrderConfirmation";

export default function OrderPage() {
  const { t } = useLanguage();
  return (
    <Suspense fallback={<p role="status">{t("order.loading")}</p>}>
      <OrderConfirmation />
    </Suspense>
  );
}
