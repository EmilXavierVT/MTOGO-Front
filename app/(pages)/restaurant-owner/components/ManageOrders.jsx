"use client";

import { useEffect, useState } from "react";
import { getOrders, acceptOrder, rejectOrder, readyOrder } from "../api";
import styles from "./ManageOrders.module.css";

const statusTexts = {
  PENDING: "Afventer restaurant",
  ACCEPTED: "Accepteret",
  REJECTED: "Afvist",
  READY_FOR_DELIVERY: "Klar til afhentning",
  UNDER_DELIVERY: "Under levering",
  DELIVERED: "Leveret",
  CANCELLED: "Annulleret",
};

function ManageOrders() {
  const [orders, setOrders] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [error, setError] = useState("");

  async function loadOrders() {
    try {
      const data = await getOrders();
      setOrders(data);
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }

  async function changeStatus(action, orderId) {
    try {
      await action(orderId);
      await loadOrders();
    } catch (e) {
      setError(e.message);
    }
  }

  useEffect(() => {
    getOrders()
      .then((data) => setOrders(data))
      .catch((e) => setError(e.message));
  }, []);

  const selectedOrder = orders.find((order) => order.id === selectedId);

  return (
    <div className={styles.box}>
      <div className={styles.header}>
        <h2>Ordrer</h2>
        <button className={styles.refresh} onClick={loadOrders}>
          Opdater
        </button>
      </div>

      {error && <p className={styles.error}>{error}</p>}
      {orders.length === 0 && !error && (
        <p className={styles.empty}>Ingen ordrer endnu.</p>
      )}

      <div className={styles.layout}>
        <div className={styles.list}>
          {orders.map((order) => (
            <button
              key={order.id}
              className={
                order.id === selectedId
                  ? `${styles.order} ${styles.selected}`
                  : styles.order
              }
              onClick={() => setSelectedId(order.id)}
            >
              <div>
                <div className={styles.name}>#{order.id.slice(0, 8)}</div>
                <div className={styles.time}>
                  {new Date(order.orderTime).toLocaleTimeString("da-DK")}
                </div>
              </div>
              <span className={styles.badge}>
                {statusTexts[order.status] || order.status}
              </span>
            </button>
          ))}
        </div>

        {selectedOrder && (
          <div className={styles.details}>
            <h3>Ordre #{selectedOrder.id.slice(0, 8)}</h3>
            <span className={styles.badge}>
              {statusTexts[selectedOrder.status] || selectedOrder.status}
            </span>
            <p>{selectedOrder.customerName}</p>
            <p>{selectedOrder.customerPhone}</p>
            <p>{selectedOrder.deliveryAddress}</p>

            {selectedOrder.lines.map((line) => (
              <div key={line.productId} className={styles.line}>
                <span>
                  {line.quantity} x {line.productName}
                </span>
                <span>{Number(line.lineTotal).toFixed(2)} kr.</span>
              </div>
            ))}

            <strong>I alt: {Number(selectedOrder.total).toFixed(2)} kr.</strong>

            {selectedOrder.status === "PENDING" && (
              <div className={styles.actions}>
                <button
                  className={styles.refresh}
                  onClick={() => changeStatus(rejectOrder, selectedOrder.id)}
                >
                  Afvis ordre
                </button>
                <button
                  className={styles.refresh}
                  onClick={() => changeStatus(acceptOrder, selectedOrder.id)}
                >
                  Acceptér ordre
                </button>
              </div>
            )}

            {selectedOrder.status === "ACCEPTED" && (
              <div className={styles.actions}>
                <button
                  className={styles.refresh}
                  onClick={() => changeStatus(readyOrder, selectedOrder.id)}
                >
                  Meld klar til afhentning
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default ManageOrders;
