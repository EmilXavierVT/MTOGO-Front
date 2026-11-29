"use client";
import { localizedContent } from "../../../i18n/content";
import { useLanguage } from "../../../i18n/LanguageProvider";
import styles from "./MenuView.module.css";

const priceFormat = new Intl.NumberFormat("da-DK", {
  style: "currency",
  currency: "DKK",
});

export default function MenuView({ menu, onAddToCart }) {
  const { t, language } = useLanguage();
  return (
    <section className={styles.box} aria-labelledby={`menu-${menu.id}`}>
      <h3 id={`menu-${menu.id}`} className={styles.menuName}>
        {localizedContent(language, menu.name, menu.nameEn)}
      </h3>
      <p className={styles.priceNote}>{t("menu.vat")}</p>
      {menu.products.length === 0 ? (
        <p className={styles.empty}>{t("menu.empty")}</p>
      ) : (
        <ul className={styles.list}>
          {menu.products.map((dish) => (
            <li
              key={dish.id}
              className={
                dish.available
                  ? styles.dish
                  : `${styles.dish} ${styles.unavailableDish}`
              }
            >
              <div className={styles.details}>
                <span className={styles.name}>{localizedContent(language, dish.nameDa, dish.nameEn)}</span>
                {localizedContent(language, dish.descriptionDa, dish.descriptionEn) && (
                  <span className={styles.description}>
                    {localizedContent(language, dish.descriptionDa, dish.descriptionEn)}
                  </span>
                )}
              </div>
              <span className={styles.price}>
                {priceFormat.format(dish.priceDkkInclVat)}
              </span>
              {dish.available ? (
                <button
                  type="button"
                  className={styles.addButton}
                  aria-label={t("cart.add", { name: localizedContent(language, dish.nameDa, dish.nameEn) })}
                  onClick={() => onAddToCart(dish)}
                >
                  +
                </button>
              ) : (
                <span className={styles.badge}>{t("menu.soldOut")}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
