"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { EMPTY_MENU, getMenuItems } from "./sidebar.config";
import { useSidebarCollapsed } from "./hooks/useSidebarCollapsed";
import SidebarHeader from "./SidebarHeader/SidebarHeader";
import SidebarNav from "./SidebarNav/SidebarNav";
import SidebarFooter from "./SidebarFooter/SidebarFooter";
import styles from "./Sidebar.module.css";

export default function Sidebar() {
  const pathname = usePathname();
  const { session, status } = useAuth();
  const { isCollapsed, toggle, expandIfCollapsed } = useSidebarCollapsed();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const isAuthenticated = status === "authenticated";
  const menuItems = isAuthenticated ? getMenuItems(session?.role) : EMPTY_MENU;

  // Cierra el drawer móvil al navegar a otra pantalla
  useEffect(() => {
    setIsMobileOpen(false);
  }, [pathname]);

  return (
    <>
      <div className={styles["sidebar__mobile-toggle"]}>
        <button
          type="button"
          onClick={() => setIsMobileOpen((prev) => !prev)}
          className={styles["sidebar__menu-button"]}
          aria-label={isMobileOpen ? "Cerrar menú" : "Abrir menú"}
        >
          {isMobileOpen ? (
            <X className={styles.sidebar__icon} />
          ) : (
            <Menu className={styles.sidebar__icon} />
          )}
        </button>
      </div>

      {isMobileOpen && (
        <div className={styles["sidebar__overlay"]} onClick={() => setIsMobileOpen(false)} />
      )}

      <div className={styles["sidebar__shell"]}>
        <aside
          className={`
            ${styles.sidebar} 
            ${isMobileOpen ? styles["sidebar--open"] : styles["sidebar--closed"]} 
            ${isCollapsed ? styles["sidebar--collapsed"] : ""}
          `}
        >
          <div className={styles["sidebar__scroll"]}>
            <SidebarHeader
              isCollapsed={isCollapsed}
              onToggleCollapse={toggle}
            />
            <SidebarNav
              menuItems={menuItems}
              isLoading={!isAuthenticated}
              isCollapsed={isCollapsed}
              expandIfCollapsed={expandIfCollapsed}
            />
          </div>

          <SidebarFooter isCollapsed={isCollapsed} />
        </aside>
      </div>
    </>
  );
}
