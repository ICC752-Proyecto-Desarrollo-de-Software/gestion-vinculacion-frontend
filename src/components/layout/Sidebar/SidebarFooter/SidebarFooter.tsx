"use client";

import { useState, useRef, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { LogOut, Settings, Moon, Sun, Monitor } from "lucide-react";
import Link from "next/link";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import Skeleton from "@/components/ui/Skeleton/Skeleton";
import { CONFIG_ITEM } from "../sidebar.config";
import styles from "../Sidebar.module.css";

const THEME_STORAGE_KEY = "vct.theme";
const THEME_OPTIONS = [
  { id: "light", icon: Sun },
  { id: "dark", icon: Moon },
  { id: "system", icon: Monitor },
] as const;

type ThemeMode = (typeof THEME_OPTIONS)[number]["id"];

/** Resuelve la preferencia `system` a un tema concreto según el SO. */
function resolveSystemTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(theme: ThemeMode) {
  if (typeof document === "undefined") return;

  const root = document.documentElement;

  // `system` también escribe `data-theme`: CSS tiene una sola fuente de verdad
  // (`:root[data-theme="dark"]`) y los logos lo leen igual que cualquier tema.
  root.setAttribute("data-theme", theme === "system" ? resolveSystemTheme() : theme);

  if (typeof window !== "undefined") {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }
}

export default function SidebarFooter({ isCollapsed }: { isCollapsed: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const { session } = useAuth();

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>("system");
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY) as ThemeMode | null;
    const resolvedTheme =
      savedTheme === "light" || savedTheme === "dark" || savedTheme === "system"
        ? savedTheme
        : "system";

    setTheme(resolvedTheme);
    applyTheme(resolvedTheme);
  }, []);

  // En modo `system` el tema sigue al SO en vivo (cambio de preferencia del sistema).
  useEffect(() => {
    if (theme !== "system" || typeof window === "undefined") return;

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = () => applyTheme("system");

    mediaQuery.addEventListener?.("change", handleChange);
    return () => mediaQuery.removeEventListener?.("change", handleChange);
  }, [theme]);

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

  const handleThemeChange = (nextTheme: ThemeMode) => {
    setTheme(nextTheme);
    applyTheme(nextTheme);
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

  const initial = session.email ? session.email.charAt(0).toUpperCase() : "?";

  return (
    <div className={styles["sidebar__footer"]} ref={menuRef}>
      {isMenuOpen && (
        <div className={styles["sidebar__footer-modal"]}>
          <div className={styles["sidebar__theme-switch"]} role="group" aria-label="Cambiar tema">
            {THEME_OPTIONS.map(({ id, icon: Icon }) => (
              <button
                key={id}
                type="button"
                className={`${styles["sidebar__theme-option"]} ${theme === id ? styles["sidebar__theme-option--active"] : ""}`}
                aria-pressed={theme === id}
                onClick={() => handleThemeChange(id)}
              >
                <Icon size={18} />
              </button>
            ))}
          </div>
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

      <button
        type="button"
        className={`${styles["sidebar__profile"]} ${styles["sidebar__profile--button"]}`}
        onClick={() => setIsMenuOpen(!isMenuOpen)}
        title={isCollapsed ? session.email : undefined}
      >
        <div className={styles["sidebar__avatar"]}>{initial}</div>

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