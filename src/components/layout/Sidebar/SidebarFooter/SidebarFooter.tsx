"use client";

import { useState, useRef, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { LogOut, Settings } from "lucide-react";
import Link from "next/link";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import Skeleton from "@/components/ui/Skeleton/Skeleton";
import { CONFIG_ITEM } from "../sidebar.config";
import styles from "../Sidebar.module.css";

export default function SidebarFooter({ isCollapsed }: { isCollapsed: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const { session } = useAuth();
  
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Cierra el menú si se hace clic fuera de él
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.replace("/login");
    } catch (error) {
      console.error("Error al cerrar sesión:", error);
    }
  };

  if (!session) {
    return (
      <div className={styles["sidebar__footer"]}>
        <div className={styles["sidebar__profile"]}>
          <Skeleton width="32px" height="32px" className={styles["sidebar__avatar-skeleton"]} />
          {!isCollapsed && (
            <div className={styles["sidebar__profile-skeleton-gap"]}>
              <Skeleton width="100%" height="0.75rem" />
              <Skeleton width="60%" height="0.75rem" />
            </div>
          )}
        </div>
      </div>
    );
  }

  // Obtiene la inicial del correo (o nombre) para el avatar
  const initial = session.email 
    ? session.email.charAt(0).toUpperCase() 
    : "?";

  return (
    <div className={styles["sidebar__footer"]} ref={menuRef}>
      
      {/* Modal / Menú emergente */}
      {isMenuOpen && (
        <div className={styles["sidebar__footer-modal"]}>
          <Link
            href={CONFIG_ITEM.href}
            className={`${styles["sidebar__modal-item"]} ${pathname === CONFIG_ITEM.href ? styles["sidebar__modal-item--active"] : ""}`}
            onClick={() => setIsMenuOpen(false)}
          >
            <Settings className={styles["sidebar__modal-icon"]} size={18} />
            <span>Configuración</span>
          </Link>
          
          <button
            type="button"
            onClick={handleLogout}
            className={styles["sidebar__modal-item"]}
          >
            <LogOut className={styles["sidebar__modal-icon"]} size={18} />
            <span>Cerrar sesión</span>
          </button>
        </div>
      )}

      {/* Botón de Perfil */}
      <button 
        type="button"
        className={`${styles["sidebar__profile"]} ${styles["sidebar__profile--button"]}`}
        onClick={() => setIsMenuOpen(!isMenuOpen)}
        title={isCollapsed ? session.email : undefined}
      >
        <div className={styles["sidebar__avatar"]}>
          {initial}
        </div>

        {!isCollapsed && (
          <div className={styles["sidebar__profile-info"]}>
            <p className={styles["sidebar__profile-email"]}>{session.email}</p>
            <div className={styles["sidebar__profile-status"]}>
              <span className={styles["sidebar__profile-dot"]} />
              <span className={styles["sidebar__profile-role"]}>{session.role}</span>
            </div>
          </div>
        )}
      </button>
    </div>
  );
}