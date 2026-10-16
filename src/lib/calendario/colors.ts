import type { CSSProperties } from "react";

/** Default event colors, also used by the new-task form. */
export const EVENT_COLORS = [
  "#3b5bdb",
  "#e0564a",
  "#2f9e6e",
  "#d98a1c",
  "#8a5cf5",
  "#d4509a",
];

/** Exposes a color to CSS as --task-color. React's CSSProperties doesn't
 *  know about custom properties, so we cast. */
export const colorVars = (color: string) =>
  ({ "--task-color": color }) as CSSProperties;
