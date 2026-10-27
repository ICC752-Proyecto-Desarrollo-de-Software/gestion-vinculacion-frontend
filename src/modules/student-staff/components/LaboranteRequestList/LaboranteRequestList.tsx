"use client";

import { useEffect, useState } from "react";
import styles from "./LaboranteRequestList.module.css";
import shared from "@/styles/shared.module.css";

export type LaboranteRequest = {
  id: string;
  name: string;
  email: string;
};

interface LaboranteRequestListProps {
  requests: LaboranteRequest[];
}

export default function LaboranteRequestList({
  requests,
}: LaboranteRequestListProps) {
  const [items, setItems] = useState(requests);

  useEffect(() => {
    setItems(requests);
  }, [requests]);

  const handleDecision = (id: string) => {
    setItems((currentItems) => currentItems.filter((request) => request.id !== id));
  };

  return (
    <section className={styles["request-list"]} aria-label="Solicitudes de laborantes">

      {items.length === 0 ? (
        <span className={styles["request-list__empty"]}>
          No hay solicitudes pendientes.
        </span>
      ) :(
        <>
          <div className={styles["request-list__info"]}>
            <span className={styles["request-list__info-count"]}>
              {items.length}
            </span>
            <span>
               Pendientes
            </span>
          </div>
          <ul className={styles["request-list__items"]}>
          {items.map(({ id, name, email }) => (
            <li key={id} className={styles["request-item"]}>
              <div className={styles["request-item__content"]}>
                <p className={styles["request-item__name"]}>{name}</p>
                <p className={styles["request-item__email"]}>{email}</p>
              </div>

              <div className={styles["request-item__actions"]}>
                <button
                  type="button"
                  onClick={() => handleDecision(id)}
                  className={`${styles["request-item__button"]} ${shared["btn-primary"]}`}
                >
                  Aceptar
                </button>
                <button
                  type="button"
                  onClick={() => handleDecision(id)}
                  className={`${styles["request-item__button"]} ${shared["btn-secondary"]}`}
                >
                  Rechazar
                </button>
              </div>
            </li>
          ))}
        </ul>
        </>
      )}
    </section>
  );
}
