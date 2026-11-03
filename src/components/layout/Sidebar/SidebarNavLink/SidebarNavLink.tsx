import Link from "next/link";
import type { NavLinkItem } from "../sidebar.config";
import styles from "../Sidebar.module.css";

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
      <div className={styles["sidebar__item-content"]}>
        <Icon className={styles["sidebar__item-icon"]} />
        <span>{name}</span>
      </div>
    </Link>
  );
}