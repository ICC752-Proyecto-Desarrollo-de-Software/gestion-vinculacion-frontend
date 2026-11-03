import { useEffect, useState } from "react";
import { isGroup, isGroupActive, type MenuItem } from "../sidebar.config";

export function useOpenGroups(menuItems: MenuItem[], pathname: string) {
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  // Al cambiar de ruta, queda abierto solo el grupo que contiene la ruta activa
  useEffect(() => {
    setOpenGroups(
      Object.fromEntries(
        menuItems.filter(isGroup).map((group) => [group.name, isGroupActive(group, pathname)]),
      ),
    );
  }, [pathname, menuItems]);

  const toggleGroup = (name: string, forceOpen = false) =>
    setOpenGroups((prev) => ({ ...prev, [name]: forceOpen || !prev[name] }));

  return { openGroups, toggleGroup };
}
