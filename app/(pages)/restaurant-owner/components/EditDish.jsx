"use client";
import ValidatedForm from "../../../components/ValidatedForm";
import { errorKey } from "../../../i18n/errors";
import { useLanguage } from "../../../i18n/LanguageProvider";

import { useState } from "react";
import { updateDish } from "../api";
import styles from "./CreateDish.module.css";

export default function EditDish({ menuId, dish, onDishUpdated, onClose }) {
  const { t } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;
    const values = new FormData(event.currentTarget);
    setLoading(true);
    setError("");
    setSaved(false);
    try {
      await updateDish(menuId, dish.id, {
        nameDa: values.get("nameDa"),
        descriptionDa: values.get("descriptionDa"),
        nameEn: values.get("nameEn"),
        descriptionEn: values.get("descriptionEn"),
        priceDkkInclVat: Number(values.get("priceDkkInclVat")),
        available: values.has("available"),
      });
      
      setSaved(true);
      try{
      await onDishUpdated();
      }
      catch {
        setError("dish.refreshFailed");
      }
    } 
    catch (error) {
      setError(errorKey(error));
    } finally {
      setLoading(false);
    }

    
  }

  return (
    <section id="dish-editor" className={`${styles.container} ${styles.editorContainer}`} aria-labelledby="edit-dish-heading">
      <ValidatedForm className={styles.form} onSubmit={handleSubmit} onChange={() => setSaved(false)}>
        <h2 id="edit-dish-heading">{t("dish.edit")}</h2>
        <div>
          <label htmlFor="edit-name-da">{t("dish.nameDa")}</label>
          <input id="edit-name-da" name="nameDa" defaultValue={dish.nameDa} maxLength={255} required />
        </div>
        <div>
          <label htmlFor="edit-description-da">{t("dish.descriptionDa")}</label>
          <textarea id="edit-description-da" name="descriptionDa" defaultValue={dish.descriptionDa} required />
        </div>
        <div>
          <label htmlFor="edit-name-en">{t("dish.nameEn")}</label>
          <input id="edit-name-en" name="nameEn" defaultValue={dish.nameEn ?? ""} maxLength={255} />
        </div>
        <div>
          <label htmlFor="edit-description-en">{t("dish.descriptionEn")}</label>
          <textarea id="edit-description-en" name="descriptionEn" defaultValue={dish.descriptionEn ?? ""} />
        </div>
        <div>
          <label htmlFor="edit-price">{t("dish.price")}</label>
          <input id="edit-price" name="priceDkkInclVat" type="number" min="0.01" max="9999999999.99" step="0.01" defaultValue={dish.priceDkkInclVat} required />
        </div>
        <label className={styles.checkboxLabel} htmlFor="edit-available">
          <input id="edit-available" name="available" type="checkbox" defaultChecked={dish.available} />{t("dish.available")}</label>
        {error && <p role="alert">{t(error)}</p>}
        {saved && <p role="status">{t("dish.saved")}</p>}
        <button className={styles.saveButton} type="submit" disabled={loading}>
          {loading ? t("dish.saving") : t("common.saveChanges")}
        </button>
        <button className={styles.cancelButton} type="button" disabled={loading} onClick={onClose}>{t("common.closeEditor")}</button>
      </ValidatedForm>
    </section>
  );
}
