import Link from "next/link";
import type { NavLinkItem } from "../sidebar.config";
// El padre define .sidebar__item-content (clase compartida, se
// referencia entera). La base .sidebar__link y el icono (.sidebar__item-icon)
// viven en ESTE módulo: los selectores que nombran link + icono necesitan
// el mismo hash en ambos. Import del padre primero → fija el orden de inyección.
import baseStyles from "../Sidebar.module.css";
import styles from "./SidebarNavLink.module.css";

interface SidebarNavLinkProps {
  item: NavLinkItem;
  isActive: boolean;
  isCollapsed: boolean;
}

export default function SidebarNavLink({ item, isActive, isCollapsed }: SidebarNavLinkProps) {
  const { name, href, icon: Icon } = item;

  return (
    <Link
      href={href}
      aria-label={name}
      title={isCollapsed ? name : undefined}
      className={`
        ${styles["sidebar__link"]}
        ${isActive ? styles["sidebar__link--active"] : styles["sidebar__link--default"]}
      `}
    >
      <div className={baseStyles["sidebar__item-content"]}>
        <Icon className={styles["sidebar__item-icon"]} />
        <span>{name}</span>
      </div>
    </Link>
  );
}