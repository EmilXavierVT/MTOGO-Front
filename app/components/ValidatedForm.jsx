"use client";

import { useState } from "react";
import { useLanguage } from "../i18n/LanguageProvider";

const labels = {
  name: "common.name", email: "auth.email", password: "auth.password",
  phone: "checkout.phone", address: "checkout.address", nameDa: "dish.nameDa",
  nameEn: "dish.nameEn", descriptionDa: "dish.descriptionDa", descriptionEn: "dish.descriptionEn",
  priceDkkInclVat: "dish.price", foodRating: "feedback.food",
  overallExperienceRating: "feedback.overall", courierRating: "feedback.courier",
};

export default function ValidatedForm({ children, onSubmit, onInput, ...props }) {
  const { t } = useLanguage();
  const [failure, setFailure] = useState(null);
  function submit(event) {
    event.preventDefault();
    for (const field of event.currentTarget.elements) {
      if (field.disabled || !field.willValidate) continue;
      const value = field.value;
      let key;
      if (field.required && !value.trim()) key = "validation.required";
      else if (field.type === "password" && field.autoComplete === "new-password" &&
        (value.length < 8 || new TextEncoder().encode(value).length > 72)) key = "validation.password";
      else if (!field.validity.valid) key = "validation.invalid";
      else if (field.maxLength > 0 && value.length > field.maxLength) key = "validation.tooLong";
      if (key) {
        setFailure({ key, field: field.dataset.labelKey || labels[field.name] || "common.name", max: field.maxLength });
        field.focus();
        return;
      }
    }
    setFailure(null);
    onSubmit?.(event);
  }
  return <form {...props} noValidate onSubmit={submit} onInput={(event) => {
    setFailure(null);
    onInput?.(event);
  }}>
    {children}
    {failure && <p role="alert">{t(failure.key, { field: t(failure.field), max: failure.max })}</p>}
  </form>;
}
