import { AuthErrorCodes, prodErrorMap } from "firebase/auth";

// Mensajes en español para los códigos más probables en el flujo de login.
// Referencia: https://firebase.google.com/docs/reference/js/auth
const ERROR_MESSAGES: Record<string, string> = {
  [AuthErrorCodes.POPUP_CLOSED_BY_USER]: "Cerraste la ventana antes de terminar. Inténtalo de nuevo.",
  [AuthErrorCodes.EXPIRED_POPUP_REQUEST]: "Se canceló la ventana de inicio de sesión.",
  [AuthErrorCodes.POPUP_BLOCKED]: "Tu navegador bloqueó la ventana emergente. Permítela e inténtalo de nuevo.",
  [AuthErrorCodes.INVALID_ORIGIN]: "Este dominio no está autorizado en la consola de Firebase (Authentication > Settings > Authorized domains).",
  [AuthErrorCodes.INVALID_API_KEY]: "API key inválida. Revisa el archivo .env.local.",
  [AuthErrorCodes.NEED_CONFIRMATION]: "Ya existe una cuenta con este correo usando otro método de acceso.",
};

/**
 * Convierte un error de firebase/auth en un mensaje apto para la UI:
 * 1. Traducción propia (si existe para ese código).
 * 2. Mensaje oficial en inglés del SDK (`prodErrorMap`, el mismo que usa Firebase en producción).
 * 3. `err.message` crudo.
 * 4. Mensaje genérico.
 */
export function getAuthErrorMessage(err: unknown): string {
  const code = (err as { code?: string }).code;
  const officialMessage = code
    ? (prodErrorMap as Record<string, string>)[code]
    : undefined;

  return (
    (code && ERROR_MESSAGES[code]) ||
    officialMessage ||
    (err instanceof Error && err.message) ||
    "No se pudo iniciar sesión."
  );
}
