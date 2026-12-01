"use client";
import { useState } from "react";
import Navbar from "./components/Navbar";
import RequiredRole from "../../components/RequiredRole";
import MenuSelector from "./components/MenuSelector";
import ManageOrders from "./components/ManageOrders";
import styles from "./restaurantOwner.module.css";
import switchStyles from "./viewSwitch.module.css";

function RestaurantOwnerPage() {
  const [view, setView] = useState("menu");

  return (
    <RequiredRole role="RESTAURANT_OWNER">
      <Navbar />
      <main className={styles.page}>
        <div className={styles.content}>
          <div className={switchStyles.switch}>
            <button
              className={switchStyles.tab}
              aria-pressed={view === "orders"}
              onClick={() => setView("orders")}
            >
              Ordrer
            </button>
            <button
              className={switchStyles.tab}
              aria-pressed={view === "menu"}
              onClick={() => setView("menu")}
            >
              Menu
            </button>
          </div>
          {view === "menu" ? <MenuSelector /> : <ManageOrders />}
        </div>
      </main>
    </RequiredRole>
  );
}

export default RestaurantOwnerPage;