"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp } from "lucide-react";

import Skeleton from "@/components/ui/Skeleton/Skeleton";
import shared from "@/styles/shared.module.css";
import {
  formatActivityType,
  formatClp,
  formatHours,
  formatRut,
} from "@/modules/reports/lib/reports";
import type { StaffPaymentRow } from "@/modules/reports/types/report";

import styles from "./PaymentReportTable.module.css";

interface PaymentReportTableProps {
  /** Filas consolidadas por laborante, con el RUT ya resuelto. */
  rows: readonly StaffPaymentRow[];
  /** Muestra filas de carga en lugar de datos. */
  loading?: boolean;
}

/**
 * Tabla consolidada del reporte con una fila expandible por laborante.
 *
 * El detalle muestra las actividades asistidas con fecha, tipo, duración y
 * pago. Los montos y horas se muestran tal como los calcula el backend.
 */
export default function PaymentReportTable({
  rows,
  loading = false,
}: PaymentReportTableProps) {
  const [expandedIds, setExpandedIds] = useState<Set<number>>(
    () => new Set(),
  );

  const toggle = (idStaff: number) => {
    setExpandedIds((current) => {
      const next = new Set(current);
      if (next.has(idStaff)) next.delete(idStaff);
      else next.add(idStaff);
      return next;
    });
  };

  if (loading) {
    return (
      <div
        className={`${shared["card"]} ${styles.loading}`}
        role="status"
        aria-label="Cargando liquidación de pagos"
      >
        {[0, 1, 2, 3, 4].map((index) => (
          <Skeleton key={index} width="100%" height="2.5rem" />
        ))}
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className={`${shared["card"]} ${styles.empty}`} role="status">
        <p className={styles.emptyText}>
          No hay actividades con asistencia confirmada en este periodo.
        </p>
        <Link className={styles.emptyLink} href="/linea-tiempo">
          Revisar actividades
        </Link>
      </div>
    );
  }

  return (
    <div className={styles.wrap}>
      <table
        className={styles.table}
        aria-label="Liquidación de pagos por laborante"
      >
        <thead>
          <tr className={styles.headRow}>
            <th scope="col" className={styles.th}>
              RUT
            </th>
            <th scope="col" className={styles.th}>
              Nombre
            </th>
            <th scope="col" className={styles.th}>
              Carrera
            </th>
            <th scope="col" className={`${styles.th} ${styles.numeric}`}>
              Actividades
            </th>
            <th scope="col" className={`${styles.th} ${styles.numeric}`}>
              Horas
            </th>
            <th scope="col" className={`${styles.th} ${styles.numeric}`}>
              Monto a liquidar
            </th>
            <th scope="col" className={styles.th}>
              Detalle
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const expanded = expandedIds.has(row.idStaff);
            const detailId = `report-activities-${row.idStaff}`;

            return (
              <Fragment key={row.idStaff}>
                <tr className={styles.row}>
                  <td className={`${styles.td} ${styles.rut}`}>
                    {formatRut(row.rut)}
                  </td>
                  <td className={`${styles.td} ${styles.name}`}>
                    {row.name}
                  </td>
                  <td className={styles.td}>{row.degreeName}</td>
                  <td className={`${styles.td} ${styles.numeric}`}>
                    {row.totalActivities}
                  </td>
                  <td className={`${styles.td} ${styles.numeric}`}>
                    {formatHours(row.totalHours)}
                  </td>
                  <td
                    className={`${styles.td} ${styles.numeric} ${styles.amount}`}
                  >
                    {formatClp(row.totalPaymentClp)}
                  </td>
                  <td className={`${styles.td} ${styles.detailCell}`}>
                    <button
                      type="button"
                      className={styles.expandButton}
                      aria-expanded={expanded}
                      aria-controls={detailId}
                      onClick={() => toggle(row.idStaff)}
                    >
                      {expanded ? (
                        <ChevronUp size={16} aria-hidden="true" />
                      ) : (
                        <ChevronDown size={16} aria-hidden="true" />
                      )}
                      {expanded ? "Contraer" : "Ver detalle"}
                    </button>
                  </td>
                </tr>

                {expanded && (
                  <tr id={detailId} className={styles.detailRow}>
                    <td colSpan={7} className={styles.detailCell}>
                      <div className={styles.detail}>
                        {row.activities.length > 0 ? (
                          <table
                            className={styles.detailTable}
                            aria-label={`Actividades de ${row.name}`}
                          >
                            <thead>
                              <tr>
                                <th scope="col" className={styles.detailTh}>
                                  Fecha
                                </th>
                                <th scope="col" className={styles.detailTh}>
                                  Tipo
                                </th>
                                <th
                                  scope="col"
                                  className={`${styles.detailTh} ${styles.numeric}`}
                                >
                                  Duración
                                </th>
                                <th
                                  scope="col"
                                  className={`${styles.detailTh} ${styles.numeric}`}
                                >
                                  Pago
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {row.activities.map((activity, index) => (
                                <tr
                                  key={`${activity.activityId}-${index}`}
                                  className={styles.detailRowItem}
                                >
                                  <td className={styles.detailTd}>
                                    {activity.activityDateLabel}
                                  </td>
                                  <td className={styles.detailTd}>
                                    {formatActivityType(activity.activityType)}
                                  </td>
                                  <td
                                    className={`${styles.detailTd} ${styles.numeric}`}
                                  >
                                    {formatHours(activity.durationHours)}
                                  </td>
                                  <td
                                    className={`${styles.detailTd} ${styles.numeric} ${styles.amount}`}
                                  >
                                    {formatClp(activity.paymentClp)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        ) : (
                          <p className={styles.detailEmpty}>
                            Este laborante no tiene actividades detalladas.
                          </p>
                        )}
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
