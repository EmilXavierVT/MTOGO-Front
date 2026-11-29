"use client";
import ValidatedForm from "../../../components/ValidatedForm";

import { useEffect, useRef, useState } from "react";
import styles from "./CreateDish.module.css";
import { createDish } from "../api";
import { useLanguage } from "../../../i18n/LanguageProvider";

function CreateDish({ menuId, onDishCreated}) {
  const { t } = useLanguage();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const dialogRef = useRef(null);

  useEffect(() => {
    if (!showCreateForm) return;
    const dialog = dialogRef.current;
    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [showCreateForm]);

  async function handleSubmitForm(event) {
    event.preventDefault();
    if (loading) return;
    setError("");
    setSuccess(false);
    const values = new FormData(event.currentTarget);
    const dish = {
      nameDa: values.get("nameDa"),
      nameEn: values.get("nameEn"),
      descriptionDa: values.get("descriptionDa"),
      descriptionEn: values.get("descriptionEn"),
      priceDkkInclVat: Number(values.get("priceDkkInclVat")),
      available: values.has("available"),
    };
    for (const field of ["nameDa", "descriptionDa"]) {
      if (!dish[field].trim()) {
        setError({ key: "validation.required", field: `dish.${field}` });
        return;
      }
    }
    if (!Number.isFinite(dish.priceDkkInclVat) || dish.priceDkkInclVat < 0.01 ||
        Math.abs(dish.priceDkkInclVat * 100 - Math.round(dish.priceDkkInclVat * 100)) > 0.000001) {
      setError({ key: "validation.price" });
      return;
    }
    setLoading(true);
    try {
      await createDish(menuId, dish);
      setShowCreateForm(false);
      setSuccess(true);
      try{
        await onDishCreated();
      } catch {
          setError({ key: "dish.refreshFailed" });
      }
    } catch (error) {
      const keys = {
        CONNECTION_FAILED: "errors.connectionFailed",
        SIGN_IN_REQUIRED: "errors.signInRequired",
        MENU_REQUIRED: "errors.menuRequired",
      };
      setError({ key: keys[error.code] || "errors.dishCreateFailed" });
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className={styles.container}>
      <button
        className={styles.createButton}
        type="button"
        onClick={() => setShowCreateForm(true)}
        aria-expanded={showCreateForm}
        aria-controls="create-dish-form"
        aria-haspopup="dialog"
      >
        {t("dish.create")}
      </button>

      {success && !error && <p role="status">{t("dish.created")}</p>}
      {error && !showCreateForm && <p role="alert">{t(error.key)}</p>}
      {showCreateForm && (
        <dialog
          ref={dialogRef}
          className={styles.modalContainer}
          aria-labelledby="create-dish-title"
          onCancel={(event) => {
            event.preventDefault();
            if (!loading) setShowCreateForm(false);
          }}
          onClick={(event) => {
            if (loading || event.target !== event.currentTarget) return;
            const bounds = event.currentTarget.getBoundingClientRect();
            if (event.clientX < bounds.left || event.clientX > bounds.right ||
                event.clientY < bounds.top || event.clientY > bounds.bottom) {
              setShowCreateForm(false);
            }
          }}
        >
        <ValidatedForm
          className={styles.form}
          id="create-dish-form"
          noValidate
          onSubmit={handleSubmitForm}
        >
          <h2 id="create-dish-title">{t("dish.create")}</h2>

          <div>
            <label htmlFor="dish-name-da">{t("dish.nameDa")}</label>
            <input id="dish-name-da" name="nameDa" type="text" maxLength={255} required/>
          </div>

          <div>
            <label htmlFor="dish-description-da">
              {t("dish.descriptionDa")}
            </label>
            <textarea id="dish-description-da" name="descriptionDa" required />
          </div>

          <div>
            <label htmlFor="dish-name-en">
              {t("dish.nameEn")}
            </label>
            <input id="dish-name-en" name="nameEn" type="text" maxLength={255} />
          </div>

          <div>
            <label htmlFor="dish-description-en">
              {t("dish.descriptionEn")}
            </label>
            <textarea id="dish-description-en" name="descriptionEn"
            />
          </div>

          <div>
            <label htmlFor="dish-price">
              {t("dish.price")}
            </label>
            <input id="dish-price" name="priceDkkInclVat" type="number" min="0.01" step="0.01" required/>
          </div>

          <div>
            <label className={styles.checkboxLabel} htmlFor="dish-available">
              <input id="dish-available" name="available" type="checkbox" defaultChecked />
              {t("dish.available")}
            </label>
          </div>

          {error && <p role="alert">{t(error.key, error.field ? { field: t(error.field) } : {})}</p>}
          <button className={styles.saveButton} type="submit" disabled={loading}>
            {loading ? t("dish.saving") : t("dish.save")}
          </button>

          <button className={styles.cancelButton} type="button" disabled={loading} onClick={() => setShowCreateForm(false)}>
            {t("common.cancel")}
          </button>
        </ValidatedForm>
        </dialog>
      )}
    </div>
  );
}

export default CreateDish;

