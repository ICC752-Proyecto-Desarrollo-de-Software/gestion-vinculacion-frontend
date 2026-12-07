"use client";

/**
 * Paginación genérica de una lista («Página X de Y» + anterior/siguiente).
 *
 * Extraída de la pestaña «Asistentes» de `ActivityDetail` con interfaz
 * agnóstica para poder reutilizarla en otros listados que paginen en el
 * cliente (p. ej. `AttendancePanel`).
 */
import { ChevronLeft, ChevronRight } from "lucide-react";

import styles from "../ActivityDetail.module.css";

interface PaginationProps {
  /** Página actual (1-based, ya acotada al rango válido). */
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export default function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav className={styles.pagination} aria-label="Paginación">
      <span className={styles.pagination__info}>
        Página {page} de {totalPages}
      </span>
      <div className={styles.pagination__actions}>
        <button
          type="button"
          className={styles.pagination__btn}
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          aria-label="Página anterior"
        >
          <ChevronLeft size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.pagination__btn}
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          aria-label="Página siguiente"
        >
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
