"use client";
import { localizedContent } from "../../../i18n/content";
import { useLanguage } from "../../../i18n/LanguageProvider";
import styles from "./DishList.module.css";

const priceFormat = new Intl.NumberFormat("da-DK", {
  style: "currency",
  currency: "DKK",
});

export default function DishList({ menu, selectedDishId, onSelectDish }) {
  const { t, language } = useLanguage();
  return (
    <section className={styles.box} aria-labelledby="dish-list-heading">
      <h2 id="dish-list-heading">{t("dish.heading")}</h2>
      <p className={styles.menuName}>{localizedContent(language, menu.name, menu.nameEn)}</p>
      {menu.products.length === 0 ? (
        <p className={styles.empty}>{t("menu.empty")}</p>
      ) : (
        <ul className={styles.list}>
          {menu.products.map((dish) => (
            <li key={dish.id}>
              <button type="button" className={styles.dish}
                aria-pressed={dish.id === selectedDishId}
                aria-controls="dish-editor"
                onClick={() => onSelectDish(dish.id)}>
              <div className={styles.details}>
                <span className={styles.name}>{localizedContent(language, dish.nameDa, dish.nameEn)}</span>
                <span className={styles.price}>
                  {priceFormat.format(dish.priceDkkInclVat)}
                </span>
              </div>
              <span className={`${styles.badge} ${dish.available ? styles.available : styles.unavailable}`}>
                <span aria-hidden="true">●</span>
                {dish.available ? t("dish.isAvailable") : t("dish.unavailable")}
              </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
