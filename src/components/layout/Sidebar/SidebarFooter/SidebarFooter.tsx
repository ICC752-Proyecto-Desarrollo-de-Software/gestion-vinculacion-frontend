import { usePathname, useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { LogOut } from "lucide-react";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import Skeleton from "@/components/ui/Skeleton/Skeleton";
import { CONFIG_ITEM } from "../sidebar.config";
import SidebarNavLink from "../SidebarNavLink/SidebarNavLink";
import styles from "../Sidebar.module.css";

function SidebarProfile() {
  const { session } = useAuth();

  // Perfil aún no resuelto
  if (!session) {
    return (
      <div className={styles["sidebar__profile"]}>
        <Skeleton width="70%" height="0.75rem" />
        <Skeleton width="40%" height="0.75rem" className={styles["sidebar__profile-skeleton-gap"]} />
      </div>
    );
  }

  return (
    <div className={styles["sidebar__profile"]}>
      <p className={styles["sidebar__profile-name"]}>{session.name || session.email}</p>
      <div className={styles["sidebar__profile-status"]}>
        <span className={styles["sidebar__profile-dot"]} />
        <span className={styles["sidebar__profile-role"]}>{session.role}</span>
      </div>
    </div>
  );
}

export default function SidebarFooter({ isCollapsed }: { isCollapsed: boolean }) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.replace("/login");
    } catch (error) {
      console.error("Error al cerrar sesión:", error);
    }
  };

  return (
    <div className={styles["sidebar__footer"]}>
      <SidebarProfile />

      <SidebarNavLink
        item={CONFIG_ITEM}
        isActive={pathname === CONFIG_ITEM.href}
        isCollapsed={isCollapsed}
      />

      <button
        type="button"
        onClick={handleLogout}
        className={styles["sidebar__logout"]}
        aria-label="Cerrar sesión"
        title={isCollapsed ? "Cerrar sesión" : undefined}
      >
        <LogOut className={styles["sidebar__logout-icon"]} />
        <span>Cerrar sesión</span>
      </button>
    </div>
  );
}