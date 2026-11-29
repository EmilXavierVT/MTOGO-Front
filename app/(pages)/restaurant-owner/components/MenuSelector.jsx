"use client";
import { localizedContent } from "../../../i18n/content";
import { errorKey } from "../../../i18n/errors";
import { useLanguage } from "../../../i18n/LanguageProvider";

import { useEffect, useState } from "react";
import OwnerContentEditor, { MenuTitleEditor } from "../../../components/OwnerContentEditor";
import CreateDish from "./CreateDish";
import DishList from "./DishList";
import EditDish from "./EditDish";
import { getMenus } from "../api";
import styles from "../restaurantOwner.module.css";
import navbarStyles from "./Navbar.module.css";

function MenuSelector() {
  const { t, language } = useLanguage();
  const [menus, setMenus] = useState([]);
  const [selectedMenuId, setSelectedMenuId] = useState(null);
  const [selectedDishId, setSelectedDishId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadMenus() {
      try {
        const menus = await getMenus();
        if (active) {
          setMenus(menus);
          setSelectedMenuId(menus[0]?.id ?? null);
        }
      } catch (error) {
        if (active) setError(errorKey(error));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadMenus();
    return () => { active = false; };
  }, []);

  async function refreshMenus() {
    const updatedMenus = await getMenus();
    setMenus(updatedMenus);
  }

  const selectedMenu = menus.find((menu) => menu.id === selectedMenuId);
  const selectedDish = selectedMenu?.products.find((dish) => dish.id === selectedDishId);

  return (
    <section aria-label={t("menu.manage")}>
      <div className={navbarStyles.menuHeaderContainer}>
      <div className={navbarStyles.menuBar} role="group" aria-label={t("menu.choose")}>
        {menus.map((menu) => (
          <button
            key={menu.id}
            type="button"
            className={navbarStyles.menuButton}
            aria-pressed={menu.id === selectedMenuId}
            onClick={() => {
              setSelectedMenuId(menu.id);
              setSelectedDishId(null);
            }}
          >
            {localizedContent(language, menu.name, menu.nameEn)}
          </button>
        ))}
      </div>
      {selectedMenu && (
        <div className={navbarStyles.createDishContainer}>
          <CreateDish key={selectedMenuId} menuId={selectedMenuId} onDishCreated={refreshMenus} />
        </div>
      )}
      </div>
      <div className={styles.workspace}>
        <aside className={styles.sidebar}>
          {selectedMenu && <MenuTitleEditor menu={selectedMenu} onSave={refreshMenus} />}
          <OwnerContentEditor />
        </aside>
        <div className={styles.mainContent}>
          {loading ? <p role="status">{t("menu.loading")}</p>
            : error ? <p role="alert">{t(error)}</p>
              : menus.length === 0 ? <p>{t("menu.none")}</p> : null}
          {selectedMenu && (
            <div className={styles.menuContent}>
              <DishList menu={selectedMenu} selectedDishId={selectedDishId} onSelectDish={setSelectedDishId} />
              <div>
                {selectedDish && (
                  <EditDish key={selectedDish.id} menuId={selectedMenuId} dish={selectedDish}
                    onDishUpdated={refreshMenus} onClose={() => setSelectedDishId(null)} />
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default MenuSelector;

