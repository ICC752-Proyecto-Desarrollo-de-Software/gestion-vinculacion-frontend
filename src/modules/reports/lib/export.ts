/**
 * Descarga de archivos en el navegador a partir de un `Blob`.
 *
 * Aislado de React y de la API para que los hooks de exportación no repitan la
 * creación de `objectURL` ni el ciclo de vida del enlace temporal.
 */

/** Dispara la descarga de un Blob con el nombre indicado. */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  link.rel = "noopener";

  document.body.appendChild(link);
  link.click();
  link.remove();

  // Firefox necesita que la URL siga viva hasta después del click.
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

/** Crea un Blob de texto (UTF-8 por defecto) y lo descarga. */
export function downloadTextFile(
  content: string,
  filename: string,
  mimeType = "text/csv;charset=utf-8",
): void {
  downloadBlob(new Blob([content], { type: mimeType }), filename);
}
