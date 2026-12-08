"use client";
import { localizedContent } from "../../../i18n/content";
import { errorKey } from "../../../i18n/errors";
import { useLanguage } from "../../../i18n/LanguageProvider";
import { useState, useEffect, useRef } from "react";
import { getRestaurants, getRestaurantMenus } from "../api";
import MenuView from "./MenuView";
import Checkout from "./Checkout";
import OrderReceipt from "./OrderReceipt";
import styles from "./DisplayRestaurant.module.css";

const priceFormat = new Intl.NumberFormat("da-DK", {
  style: "currency",
  currency: "DKK",
});

export default function DisplayRestaurant({ guest = false }) {
  const { t, language } = useLanguage();
  const [restaurants, setRestaurants] = useState([]);
  const [selectedRestaurantId, setSelectedRestaurantId] = useState(null);
  const [menuState, setMenuState] = useState({
    restaurantId: null,
    menus: [],
    loading: false,
    error: "",
  });
  const menuRequestId = useRef(0);
  const [cart, setCart] = useState([]);
  const [checkingOut, setCheckingOut] = useState(false);
  const [guestOrder, setGuestOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cartError, setCartError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadRestaurants() {
      try {
        const data = await getRestaurants();
        if (active) {
          setRestaurants(data);
        }
      } catch (error) {
        if (active) {
          setError(errorKey(error));
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadRestaurants();
    return () => {
      active = false;
      menuRequestId.current += 1;
    };
  }, []);

  async function selectRestaurant(restaurantId) {
    const requestId = ++menuRequestId.current;
    setSelectedRestaurantId(restaurantId);
    setMenuState({ restaurantId, menus: [], loading: true, error: "" });
    try {
      const data = await getRestaurantMenus(restaurantId);
      if (requestId !== menuRequestId.current) return;
      setMenuState({ restaurantId, menus: data, loading: false, error: "" });
    } catch (error) {
      if (requestId !== menuRequestId.current) return;
      setMenuState({
        restaurantId,
        menus: [],
        loading: false,
        error: errorKey(error, "errors.menus"),
      });
    }
  }

  function toggleRestaurant(restaurantId) {
  if (selectedRestaurantId === restaurantId) {
    menuRequestId.current += 1;
    setSelectedRestaurantId(null);
    return;
  }

  selectRestaurant(restaurantId);
}

  function addToCart(dish, restaurantId) {
    if (cart.length > 0 && cart[0].restaurantId !== restaurantId) {
      setCartError(
        "cart.oneRestaurant",
      );
      return;
    }
    setCartError("");

    const existingItem = cart.find((item) => item.dish.id === dish.id);

    if (existingItem) {
      const updatedCart = cart.map((item) => {
        if (item.dish.id === dish.id) {
          return { ...item, quantity: item.quantity + 1 };
        }
        return item;
      });
      setCart(updatedCart);
    } else {
      setCart([
        ...cart,
        { dish, quantity: 1, restaurantId },
      ]);
    }
  }

  function changeQuantity(dishId, change) {
    const updatedCart = cart.map((item) => {
      if (item.dish.id === dishId) {
        return { ...item, quantity: item.quantity + change };
      }
      return item;
    });
    setCart(updatedCart.filter((item) => item.quantity > 0));
  }

  function emptyCart() {
    setCart([]);
    setCartError("");
  }

  let total = 0;
  for (const item of cart) {
    total += item.dish.priceDkkInclVat * item.quantity;
  }

  if (loading) return <p role="status">{t("restaurant.loading")}</p>;
  if (error) return <p role="alert">{t(error)}</p>;
  if (restaurants.length === 0) return <p>{t("restaurant.empty")}</p>;

  const selectedRestaurant = restaurants.find(
    (restaurant) => restaurant.id === selectedRestaurantId,
  );

  if (guestOrder) {
    return <OrderReceipt order={guestOrder} guest onBack={() => setGuestOrder(null)} />;
  }

  if (checkingOut) {
    return (
      <Checkout
        cart={cart}
        guest={guest}
        restaurant={restaurants.find((restaurant) => restaurant.id === cart[0]?.restaurantId)}
        onCartChange={setCart}
        onBack={() => setCheckingOut(false)}
        onComplete={(order) => {
          emptyCart();
          setCheckingOut(false);
          if (guest) setGuestOrder(order);
        }}
      />
    );
  }

  return (
    <section className={styles.container} aria-label={t("restaurant.heading")}>
      <h2 className={styles.sectionTitle}>{t("restaurant.heading")}</h2>

      <ul className={styles.restaurantList}>
        {restaurants.map((restaurant) => (
          <li key={restaurant.id}>
            <button
              type="button"
              className={styles.restaurantCard}
              aria-pressed={restaurant.id === selectedRestaurantId}
              onClick={() => toggleRestaurant(restaurant.id)}
            >
              <span className={styles.restaurantInfo}>
                <span className={styles.restaurantName}>
                  {localizedContent(language, restaurant.name, restaurant.nameEn) || restaurant.address}
                  </span>
                  <span className={styles.restaurantRating}>{restaurant.address}</span>
                  <span>{localizedContent(language, restaurant.descriptionDa, restaurant.descriptionEn)}
                </span>
                {restaurant.rating != null && (
                  <span className={styles.restaurantRating}>
                    {t("restaurant.rating", { rating: restaurant.rating })}
                  </span>
                )}
              </span>
              <span className={styles.chevron} aria-hidden="true">
                ›
              </span>
            </button>
          </li>
        ))}
      </ul>

      <div className={styles.orderLayout}>
        <div className={styles.menus}>
          {selectedRestaurant ? (
            <>
              {menuState.loading && <p role="status">{t("menu.loading")}</p>}
              {menuState.error && (
                <div className={styles.menuError}>
                  <p role="alert">{t(menuState.error)}</p>
                  <button
                    type="button"
                    className={styles.retryButton}
                    onClick={() => selectRestaurant(selectedRestaurantId)}
                  >{t("menu.retry")}</button>
                </div>
              )}
              {menuState.menus.map((menu) => (
                <MenuView
                  key={menu.id}
                  menu={menu}
                  onAddToCart={(dish) => addToCart(dish, menuState.restaurantId)}
                />
              ))}
            </>
          ) : (
            <p className={styles.hint}>{t("restaurant.select")}</p>
          )}
        </div>

        <aside className={styles.cart} aria-label={t("cart.heading")}>
          <h2>{t("order.heading")}</h2>
          {cartError && (
            <p className={styles.cartError} role="alert">
              {t(cartError)}
            </p>
          )}
          {cart.length === 0 ? (
            <p className={styles.empty}>{t("cart.empty")}</p>
          ) : (
            <>
              <ul className={styles.cartList}>
                {cart.map((item) => (
                  <li key={item.dish.id} className={styles.cartItem}>
                    <span className={styles.itemName}>{localizedContent(language, item.dish.nameDa, item.dish.nameEn)}</span>
                    <div className={styles.quantityControls}>
                      <button
                        type="button"
                        className={styles.quantityButton}
                        aria-label={t("cart.removeOne", { name: localizedContent(language, item.dish.nameDa, item.dish.nameEn) })}
                        onClick={() => changeQuantity(item.dish.id, -1)}
                      >
                        −
                      </button>
                      <span className={styles.quantity}>{item.quantity}</span>
                      <button
                        type="button"
                        className={styles.quantityButton}
                        aria-label={t("cart.addOne", { name: localizedContent(language, item.dish.nameDa, item.dish.nameEn) })}
                        onClick={() => changeQuantity(item.dish.id, 1)}
                      >
                        +
                      </button>
                    </div>
                    <span className={styles.itemPrice}>
                      {priceFormat.format(
                        item.dish.priceDkkInclVat * item.quantity,
                      )}
                    </span>
                  </li>
                ))}
              </ul>
              <p className={styles.total}>
                <span>{t("cart.total")}</span>
                <span>{priceFormat.format(total)}</span>
              </p>
              <button
                type="button"
                className={styles.checkoutButton}
                onClick={() => setCheckingOut(true)}
              >{t("cart.checkout")}</button>
              <button
                type="button"
                className={styles.emptyCartButton}
                onClick={emptyCart}
              >{t("cart.clear")}</button>
            </>
          )}
        </aside>
      </div>
    </section>
  );
}
