/**
 * Mensaje de error de un campo del formulario.
 *
 * Se renderiza bajo el input y queda asociado vía `aria-describedby` +
 * `aria-invalid` en el campo para lectores de pantalla.
 */

export default function FieldError({
  fieldId,
  message,
}: {
  /** Id del campo al que pertenece (se le agrega `-error`). */
  fieldId: string;
  message?: string;
}) {
  if (!message) return null;
  return (
    <p id={`${fieldId}-error`} role="alert" className="text-xs text-red-600 mt-1">
      {message}
    </p>
  );
}
