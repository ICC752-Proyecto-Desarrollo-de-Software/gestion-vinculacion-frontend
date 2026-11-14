"use client";

import Image from "next/image";
import { ChevronsLeft, ChevronsRight } from "lucide-react";
import { useEffect, useState } from "react";
// El import del padre va primero: define .sidebar__icon y fija el orden de inyección.
import baseStyles from "../Sidebar.module.css";
import styles from "./SidebarHeader.module.css";

interface SidebarHeaderProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

function getResolvedTheme(): "light" | "dark" {
  if (typeof document === "undefined") return "light";

  const rootTheme = document.documentElement.dataset.theme;
  if (rootTheme === "light" || rootTheme === "dark") {
    return rootTheme;
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export default function SidebarHeader({ isCollapsed, onToggleCollapse }: SidebarHeaderProps) {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const updateTheme = () => setTheme(getResolvedTheme());

    updateTheme();

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleThemeChange = () => updateTheme();

    mediaQuery.addEventListener?.("change", handleThemeChange);

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === "attributes" && mutation.attributeName === "data-theme") {
          updateTheme();
          break;
        }
      }
    });

    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    return () => {
      mediaQuery.removeEventListener?.("change", handleThemeChange);
      observer.disconnect();
    };
  }, []);

  const logoSrc = theme === "dark" ? "/logo_ufro_lt.png" : "/logo_ufro.png";

  return (
    <div className={styles["sidebar__header"]}>
      <div className={styles["sidebar__brand"]}>
        <Image
          src={logoSrc}
          alt="UFRO Vinculación Temprana"
          width={1303}
          height={442}
          className={styles["sidebar__logo"]}
          priority
        />
      </div>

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
          <ChevronsRight className={baseStyles["sidebar__icon"]} />
        ) : (
          <ChevronsLeft className={baseStyles["sidebar__icon"]} />
        )}
      </button>
    </div>
  );
}
