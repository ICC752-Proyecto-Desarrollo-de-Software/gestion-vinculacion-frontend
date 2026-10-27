import React from "react";
import styles from "./Skeleton.module.css";

interface SkeletonProps {
  /** Ancho CSS (ej. `"60%"`, `120`). */
  width?: string | number;
  /** Alto CSS por defecto: `1rem`. */
  height?: string | number;
  /** Radio de borde por defecto: `0.5rem`. */
  radius?: string;
  /** Clase extra para posicionarlo dentro de un layout. */
  className?: string;
}

/**
 * Bloque genérico de skeleton (placeholder con animación de brillo).
 *
 * Decorativo: `aria-hidden`, el estado de carga comunicable se declara en el
 * contenedor que lo agrupa (`role="status"`). Respeta
 * `prefers-reduced-motion` desactivando la animación.
 */
export default function Skeleton({
  width,
  height = "1rem",
  radius = "0.5rem",
  className,
}: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={`${styles.skeleton}${className ? ` ${className}` : ""}`}
      style={{ width, height, borderRadius: radius }}
    />
  );
}
