import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { isGroupActive, type NavGroupItem } from "../sidebar.config";
import styles from "../Sidebar.module.css";

interface SidebarNavGroupProps {
  group: NavGroupItem;
  pathname: string;
  isOpen: boolean;
  isCollapsed: boolean;
  onToggle: () => void;
}

export default function SidebarNavGroup({
  group, pathname, isOpen, isCollapsed, onToggle,
}: SidebarNavGroupProps) {
  const Icon = group.icon;
  const isActive = isGroupActive(group, pathname);

  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        aria-label={group.name}
        aria-expanded={isOpen}
        title={isCollapsed ? group.name : undefined}
        className={`
          ${styles["sidebar__item-button"]} 
          ${isActive 
            ? styles["sidebar__item-button--active"] 
            : styles["sidebar__item-button--default"]
          }
        `}
      >
        <div className={styles["sidebar__item-content"]}>
          <Icon className={styles["sidebar__item-icon"]} />
          <span>{group.name}</span>
        </div>
        <ChevronDown
          className={`
            ${styles["sidebar__chevron"]} 
            ${isOpen ? styles["sidebar__chevron--open"] : ""}
          `}
        />
      </button>

      {isOpen && (
        <div className={styles["sidebar__submenu"]}>
          {group.subItems.map(({ name, href, icon: SubIcon }) => {
            const isSubActive = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`
                  ${styles["sidebar__submenu-link"]} 
                  ${isSubActive 
                    ? styles["sidebar__submenu-link--active"] 
                    : styles["sidebar__submenu-link--default"]
                  }
                `}
              >
                <SubIcon className={styles["sidebar__submenu-icon"]} />
                <span>{name}</span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
