"use client";

import { useId, useMemo } from "react";

import shared from "@/styles/shared.module.css";
import { MONTH_NAMES } from "@/modules/reports/lib/reports";

import styles from "./PeriodSelector.module.css";

interface PeriodSelectorProps {
  /** Mes seleccionado (1–12). */
  month: number;
  /** Año seleccionado. */
  year: number;
  /** Se invoca con (mes, año) cuando cambia cualquiera de los dos. */
  onChange: (month: number, year: number) => void;
}

const FIRST_YEAR = 2020;

/**
 * Selector de periodo del reporte.
 *
 * Si el año elegido es el actual, los meses posteriores al actual quedan
 * deshabilitados. Al cambiar a un año anterior se conserva el mes.
 */
export default function PeriodSelector({
  month,
  year,
  onChange,
}: PeriodSelectorProps) {
  const baseId = useId();
  const monthId = `${baseId}-month`;
  const yearId = `${baseId}-year`;

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  const years = useMemo(() => {
    const options: number[] = [];
    for (let value = currentYear; value >= FIRST_YEAR; value -= 1) {
      options.push(value);
    }
    return options;
  }, [currentYear]);

  const isFutureMonth = (value: number) =>
    year === currentYear && value > currentMonth;

  const handleYearChange = (nextYear: number) => {
    const nextMonth =
      nextYear === currentYear && month > currentMonth
        ? currentMonth
        : month;
    onChange(nextMonth, nextYear);
  };

  return (
    <div className={styles.selector}>
      <div className={styles.field}>
        <label className={styles.label} htmlFor={monthId}>
          Mes
        </label>
        <select
          id={monthId}
          className={shared.input}
          value={month}
          onChange={(event) => onChange(Number(event.target.value), year)}
          aria-label="Mes del reporte"
        >
          {MONTH_NAMES.map((name, index) => {
            const value = index + 1;
            return (
              <option
                key={name}
                value={value}
                disabled={isFutureMonth(value)}
              >
                {name}
              </option>
            );
          })}
        </select>
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor={yearId}>
          Año
        </label>
        <select
          id={yearId}
          className={shared.input}
          value={year}
          onChange={(event) => handleYearChange(Number(event.target.value))}
          aria-label="Año del reporte"
        >
          {years.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
