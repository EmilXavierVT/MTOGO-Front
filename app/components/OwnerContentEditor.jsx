"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "../i18n/LanguageProvider";
import { localizedContent } from "../i18n/content";
import { errorKey } from "../i18n/errors";
import { getOwnedRestaurants, updateRestaurant, updateMenu } from "../(pages)/restaurant-owner/api";
import ValidatedForm from "./ValidatedForm";
import formStyles from "../(pages)/restaurant-owner/components/CreateDish.module.css";
import styles from "./OwnerContentEditor.module.css";

function ContentForm({ value, restaurant, onSave }) {
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  async function save(event) {
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const details = Object.fromEntries(data);
    setBusy(true);
    setNotice("");
    try {
      await (restaurant ? updateRestaurant(value.id, details) : updateMenu(value.id, details));
      await onSave?.();
      setNotice("dish.saved");
    } catch (error) {
      setNotice(errorKey(error));
    } finally { setBusy(false); }
  }
  return <div className={`${formStyles.container} ${formStyles.editorContainer}`}><ValidatedForm className={formStyles.form} onSubmit={save}>
    <fieldset className={styles.fields} disabled={busy}>
      <legend className={styles.legend}>{t(restaurant ? "owner.restaurant" : "menu.editTitle")}</legend>
      <label>{t(restaurant ? "owner.nameDa" : "menu.nameDa")}
        <input name="name" defaultValue={value.name} required maxLength={255} />
      </label>
      <label>{t(restaurant ? "owner.nameEn" : "menu.nameEn")}
        <input name="nameEn" defaultValue={value.nameEn ?? ""} maxLength={255} />
      </label>
      {restaurant && <>
        <label>{t("owner.descriptionDa")}
          <textarea name="descriptionDa" defaultValue={value.descriptionDa ?? ""} required />
        </label>
        <label>{t("owner.descriptionEn")}
          <textarea name="descriptionEn" defaultValue={value.descriptionEn ?? ""} />
        </label>
      </>}
      <button className={formStyles.saveButton} type="submit">{t(busy ? "dish.saving" : "common.saveChanges")}</button>
    </fieldset>
    {notice && <p role={notice === "dish.saved" ? "status" : "alert"}>{t(notice)}</p>}
  </ValidatedForm></div>;
}

export function MenuTitleEditor({ menu, onSave }) {
  const { t } = useLanguage();
  return <details className={styles.settings}>
    <summary>{t("menu.editTitle")}</summary>
    <div className={styles.body}><ContentForm key={menu.id} value={menu} onSave={onSave} /></div>
  </details>;
}

export default function OwnerContentEditor() {
  const { t, language } = useLanguage();
  const [restaurants, setRestaurants] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    getOwnedRestaurants().then(
      (data) => { if (active) setRestaurants(data); },
      (failure) => { if (active) setError(errorKey(failure)); },
    );
    return () => { active = false; };
  }, []);
  return <section className={styles.settings} aria-label={t("owner.restaurant")}>
    <h2 className={styles.heading}>{t("owner.restaurant")}</h2>
    {error ? <p role="alert">{t(error)}</p> : !restaurants ? <p role="status">{t("common.loading")}</p>
      : restaurants.length === 0 ? <p>{t("owner.empty")}</p>
        : restaurants.map((restaurant) => <details className={styles.restaurant} key={restaurant.id}>
          <summary>{localizedContent(language, restaurant.name, restaurant.nameEn)}</summary>
          <div className={styles.body}><ContentForm value={restaurant} restaurant onSave={async () => setRestaurants(await getOwnedRestaurants())} /></div>
        </details>)}
  </section>;
}
