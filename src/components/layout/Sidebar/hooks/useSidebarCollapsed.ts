import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "sidebar-collapsed";
const DESKTOP_QUERY = "(min-width: 768px)";

export function useSidebarCollapsed() {
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Se lee en un efecto para evitar errores de hidratación
  useEffect(() => {
    try {
      setIsCollapsed(localStorage.getItem(STORAGE_KEY) === "true");
    } catch {
      /* localStorage no disponible */
    }
  }, []);

  const setCollapsed = useCallback((value: boolean) => {
    setIsCollapsed(value);
    try {
      localStorage.setItem(STORAGE_KEY, String(value));
    } catch {
      /* ignorar */
    }
  }, []);

  const toggle = useCallback(() => setCollapsed(!isCollapsed), [isCollapsed, setCollapsed]);

  // Si está contraído en escritorio, lo expande y devuelve true
  const expandIfCollapsed = useCallback(() => {
    if (isCollapsed && window.matchMedia(DESKTOP_QUERY).matches) {
      setCollapsed(false);
      return true;
    }
    return false;
  }, [isCollapsed, setCollapsed]);

  return { isCollapsed, toggle, expandIfCollapsed };
}
