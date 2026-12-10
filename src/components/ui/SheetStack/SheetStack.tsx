"use client";

/**
 * Pila genérica de side sheets.
 *
 * Permite que una hoja abra otra encima (p. ej. el detalle de una actividad
 * abre el perfil de un laborante) y que la hoja inferior se desplace a la
 * derecha, fuera de vista, mientras la superior esté abierta.
 *
 * Contrato:
 *
 *  - `push({ key, node })` agrega una hoja a la pila; `node` debe ser un
 *    componente basado en `SideSheet` que acepte la prop `shifted`
 *    (LaboranteSheet, ActivityDetailSheet, …). Reemplazar con la misma `key`
 *    actualiza la hoja en lugar de apilar dos.
 *  - `pop(key?)` cierra la última hoja (o la indicada). Al bajar `depth`,
 *    la hoja inferior quita la clase `side-sheet--pushed` y vuelve con la
 *    transición a su posición original.
 *  - `isShifted(key)` es `true` si la hoja con esa `key` no es la de arriba:
 *    la hoja base la consulta con su propia key constante
 *    (`ActivityDetailSheet` usa `"activity-detail"`).
 *
 * Con `depth = 0` no se renderiza nada distinto al comportamiento anterior:
 * cada hoja vive donde siempre y abre/cierra por su propio estado.
 */
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export interface SheetStackEntry {
  /** Identidad de la hoja: la misma key reemplaza en vez de apilar. */
  key: string;
  /** Nodo de la hoja (componente `SideSheet`-based). */
  node: ReactNode;
}

type SheetStackValue = {
  /** Número de hojas apiladas sobre la base. `0` = sin pila. */
  depth: number;
  /** Key de la hoja más reciente; `null` si la pila está vacía. */
  topKey: string | null;
  /** Abre (o reemplaza) una hoja encima de las demás. */
  push: (entry: SheetStackEntry) => void;
  /** Cierra la última hoja, o la indicada por `key`. */
  pop: (key?: string) => void;
  /** `true` si la hoja con esa `key` no es la más reciente (debe desplazarse). */
  isShifted: (key: string) => boolean;
};

const SheetStackContext = createContext<SheetStackValue | null>(null);

export function SheetStackProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<SheetStackEntry[]>([]);

  const push = useCallback((entry: SheetStackEntry) => {
    setEntries((prev) => {
      const withoutSameKey = prev.filter((item) => item.key !== entry.key);
      return [...withoutSameKey, entry];
    });
  }, []);

  const pop = useCallback((key?: string) => {
    setEntries((prev) => {
      if (prev.length === 0) return prev;
      const index = key
        ? prev.findIndex((item) => item.key === key)
        : prev.length - 1;
      if (index === -1) return prev;
      return prev.filter((_, i) => i !== index);
    });
  }, []);

  const value = useMemo<SheetStackValue>(() => {
    const topKey = entries.length > 0 ? entries[entries.length - 1].key : null;
    return {
      depth: entries.length,
      topKey,
      push,
      pop,
      isShifted: (key: string) => entries.length > 0 && topKey !== key,
    };
  }, [entries, push, pop]);

  return (
    <SheetStackContext.Provider value={value}>
      {children}
      {/* Hojas apiladas: se pintan por encima de la hoja base. */}
      {entries.map((entry) => (
        <div key={entry.key}>{entry.node}</div>
      ))}
    </SheetStackContext.Provider>
  );
}

export function useSheetStack() {
  const context = useContext(SheetStackContext);

  if (!context) {
    throw new Error("useSheetStack must be used within a SheetStackProvider");
  }

  return context;
}
