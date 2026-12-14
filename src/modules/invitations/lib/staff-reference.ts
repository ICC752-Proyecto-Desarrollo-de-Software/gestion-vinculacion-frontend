/**
 * Referencias legibles de laborantes para mensajes de error.
 *
 * El backend describe algunos conflictos con el `id_staff` del laborante
 * (p. ej. «El laborante con id 12 ya está asignado a esta actividad.»). En la
 * UI ese número no es representativo: se reemplaza por su nombre y correo
 * cuando la capa API los conoce.
 */

export interface StaffReference {
  name?: string | null;
  email?: string | null;
}

/** Nombre y correo del laborante, o el que exista; `null` si no hay datos. */
export function formatStaffLabel(reference?: StaffReference | null): string | null {
  const name = reference?.name?.trim();
  const email = reference?.email?.trim();
  if (name && email) return `${name} (${email})`;
  return name || email || null;
}

/**
 * Sujeto para un mensaje de error: «laborante Nombre (correo)» o, si no hay
 * datos, «laborante con id N» (fallback al mensaje original del backend).
 */
export function staffMention(staffId: number, label?: string | null): string {
  return label ? `laborante ${label}` : `laborante con id ${staffId}`;
}

/** `true` si el mensaje menciona a un laborante por su id. */
export function messageMentionsStaffId(message: string): boolean {
  return /laborante con id \d+/i.test(message);
}

/**
 * Reemplaza cada «laborante con id N» por su etiqueta legible. Si un id no
 * tiene etiqueta resuelta, se conserva el texto original.
 */
export function replaceStaffIdsInMessage(
  message: string,
  labelsById: Map<number, string>,
): string {
  return message.replace(
    /(laborante) con id (\d+)/gi,
    (match, word: string, rawId: string) => {
      const label = labelsById.get(Number(rawId));
      return label ? `${word} ${label}` : match;
    },
  );
}
