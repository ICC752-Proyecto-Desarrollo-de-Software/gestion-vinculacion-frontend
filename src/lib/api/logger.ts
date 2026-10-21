/**
 * Logger mínimo para la capa API.
 *
 * - `debug` solo se emite fuera de producción.
 * - `warn` y `error` siempre se emiten.
 *
 * Regla: nunca pasar tokens, cuerpos de petición ni cuerpos de respuesta.
 * (Los errores 422 de FastAPI incluyen el valor enviado en `input`, es decir,
 * datos personales del usuario.) Loguear solo método, ruta, status y duración.
 */

const IS_DEV = process.env.NODE_ENV !== "production";

export function createLogger(scope: string) {
  const prefix = `[${scope}]`;

  return {
    debug: (...args: unknown[]): void => {
      if (IS_DEV) console.debug(prefix, ...args);
    },
    warn: (...args: unknown[]): void => {
      console.warn(prefix, ...args);
    },
    error: (...args: unknown[]): void => {
      console.error(prefix, ...args);
    },
  };
}

export type Logger = ReturnType<typeof createLogger>;
