"use client";

/**
 * Paginación de la lista de asistentes de `ActivityDetail`.
 *
 * Diez por página (server-side no pagina `attendees`, viene en la actividad).
 * La página se resetea al cambiar de actividad o al variar el número de
 * asistentes, y se acota al rango válido para que un corte repentino no deje
 * la vista vacía.
 */
import { useEffect, useMemo, useState } from "react";

export const ATTENDEES_PER_PAGE = 10;

interface UseAttendeesPaginationOptions {
  attendees: readonly string[];
  /** Cambia al cambiar de actividad (o al variar la lista). */
  resetKey: string | number | null | undefined;
}

export function useAttendeesPagination({
  attendees,
  resetKey,
}: UseAttendeesPaginationOptions) {
  const [page, setPage] = useState(1);

  const totalPages = Math.max(
    1,
    Math.ceil(attendees.length / ATTENDEES_PER_PAGE),
  );
  const safePage = Math.min(page, totalPages);

  const paginatedAttendees = useMemo(() => {
    const start = (safePage - 1) * ATTENDEES_PER_PAGE;
    return attendees.slice(start, start + ATTENDEES_PER_PAGE);
  }, [attendees, safePage]);

  // Reinicia a la página 1 cuando cambia la actividad o el número de asistentes.
  useEffect(() => {
    setPage(1);
  }, [resetKey, attendees.length]);

  return { page: safePage, totalPages, paginatedAttendees, setPage };
}
