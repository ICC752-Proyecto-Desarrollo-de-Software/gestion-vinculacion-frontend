import { usePathname } from "next/navigation";
import Skeleton from "@/components/ui/Skeleton/Skeleton";
import { isGroup, type MenuItem } from "../sidebar.config";
import { useOpenGroups } from "../hooks/useOpenGroups";
import SidebarNavGroup from "../SidebarNavGroup/SidebarNavGroup";
import SidebarNavLink from "../SidebarNavLink/SidebarNavLink";
import styles from "../Sidebar.module.css";

interface SidebarNavProps {
  menuItems: MenuItem[];
  isLoading: boolean;
  isCollapsed: boolean;
  expandIfCollapsed: () => boolean;
}

export default function SidebarNav({
  menuItems, isLoading, isCollapsed, expandIfCollapsed,
}: SidebarNavProps) {
  const pathname = usePathname();
  const { openGroups, toggleGroup } = useOpenGroups(menuItems, pathname);

  // Si estaba contraído, el primer clic expande el sidebar y abre el grupo
  const handleToggleGroup = (name: string) => {
    const wasCollapsed = expandIfCollapsed();
    toggleGroup(name, wasCollapsed);
  };

  return (
    <nav className={styles["sidebar__nav"]} aria-busy={isLoading}>
      {isLoading
        ? /* Sesión resolviendo: nunca pintar el menú de un rol equivocado */
          Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} height="2.5rem" radius="0.75rem" />
          ))
        : menuItems.map((item) =>
            isGroup(item) ? (
              <SidebarNavGroup
                key={item.name}
                group={item}
                pathname={pathname}
                isOpen={Boolean(openGroups[item.name])}
                isCollapsed={isCollapsed}
                onToggle={() => handleToggleGroup(item.name)}
              />
            ) : (
              <SidebarNavLink
                key={item.name}
                item={item}
                isActive={pathname === item.href}
                isCollapsed={isCollapsed}
              />
            ),
          )}
    </nav>
  );
}
