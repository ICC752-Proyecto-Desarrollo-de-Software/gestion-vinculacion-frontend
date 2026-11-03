import Image from "next/image";
import { X, ChevronsLeft, ChevronsRight } from "lucide-react";
import styles from "../Sidebar.module.css";

interface SidebarHeaderProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
}

export default function SidebarHeader({
  isCollapsed, onToggleCollapse, onCloseMobile,
}: SidebarHeaderProps) {
  return (
    <div className={styles["sidebar__header"]}>
      <picture className={styles["sidebar__brand"]}>
        <source media="(prefers-color-scheme: dark)" srcSet="/logo_ufro_lt.png" />
        <Image
          src="/logo_ufro.png"
          alt="UFRO Vinculación Temprana"
          width={1303}
          height={442}
          className={styles["sidebar__logo"]}
        />
      </picture>

      {/* Solo escritorio: contraer / expandir */}
      <button
        type="button"
        onClick={onToggleCollapse}
        className={styles["sidebar__collapse-button"]}
        aria-label={isCollapsed ? "Expandir menú lateral" : "Contraer menú lateral"}
        aria-expanded={!isCollapsed}
        title={isCollapsed ? "Expandir menú" : "Contraer menú"}
      >
        {isCollapsed ? (
          <ChevronsRight className={styles["sidebar__icon"]} />
        ) : (
          <ChevronsLeft className={styles["sidebar__icon"]} />
        )}
      </button>
    </div>
  );
}
