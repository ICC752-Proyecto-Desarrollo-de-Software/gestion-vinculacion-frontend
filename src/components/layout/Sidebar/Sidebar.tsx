"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import Skeleton from "@/components/ui/Skeleton/Skeleton";
import {
  Home,
  LayoutGrid,
  Calendar,
  Clock,
  Mail,
  BriefcaseBusiness,
  Users,
  Send,
  UserPlus,
  BarChart3,
  History,
  FileCheck,
  Settings,
  LogOut,
  ChevronDown,
  Menu,
  X,
} from "lucide-react";
import styles from "./Sidebar.module.css";

interface SubMenuItem {
  name: string;
  href: string;
  icon: React.ElementType;
}

interface MenuItem {
  name: string;
  href?: string;
  icon: React.ElementType;
  subItems?: SubMenuItem[];
}

/**
 * Fuente de verdad de qué ruta pertenece a cuál rol: los route groups
 * `src/app/(dashboard)/(coordinador)/` y `src/app/(dashboard)/(laborante)/`.
 * Estos menús solo filtran la UI; la protección real de la URL vive en los
 * layouts de cada grupo (`RoleGuard`). Al agregar una ruta de gestión, crearla
 * dentro del grupo que corresponda a su rol.
 */
// Menú para Coordinador
const menuItemsCoordinador: MenuItem[] = [
  { name: "Inicio", href: "/", icon: Home },
  {
    name: "Actividades",
    icon: LayoutGrid,
    subItems: [
      { name: "Calendario", href: "/calendario", icon: Calendar },
      { name: "Línea de tiempo", href: "/linea-tiempo", icon: Clock },
      { name: "Invitaciones", href: "/invitaciones", icon: Mail },
    ],
  },
  {
    name: "Equipo",
    icon: BriefcaseBusiness,
    subItems: [
      { name: "Miembros", href: "/miembros", icon: Users },
      { name: "Solicitudes", href: "/solicitudes", icon: UserPlus },
    ],
  },
  { name: "Trazabilidad", href: "/trazabilidad", icon: Send },
  { name: "Informes", href: "/informes", icon: BarChart3 },
];

// Menú para Laborante
const menuItemsLaborante: MenuItem[] = [
  { name: "Inicio", href: "/", icon: Home },
  {
    name: "Actividades",
    icon: LayoutGrid,
    subItems: [
      { name: "Calendario", href: "/calendario", icon: Calendar },
      { name: "Invitaciones", href: "/invitaciones", icon: Mail },
      { name: "Historial", href: "/historial", icon: History },
    ],
  },
  { name: "Constancias", href: "/constancias", icon: FileCheck },
];

/** Menú vacío mientras no hay sesión: evita pintar el menú de un rol equivocado. */
const EMPTY_MENU: MenuItem[] = [];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { session, status } = useAuth();

  // Seleccionar los ítems según el rol del usuario autenticado
  const isAuthenticated = status === "authenticated";
  const isLaborante = session?.role === "laborante";
  const menuItems = !isAuthenticated
    ? EMPTY_MENU
    : isLaborante
      ? menuItemsLaborante
      : menuItemsCoordinador;

  // Estado para abrir/cerrar el sidebar en móviles
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  // Función helper para saber si una sub-ruta está activa
  const isSubItemActive = (subItems?: SubMenuItem[]) => {
    return subItems?.some((sub) => pathname === sub.href);
  };

  const isConfigActive = pathname === "/configuracion";

  // Estado para desplegar "Actividades"
  const [isActividadesOpen, setIsActividadesOpen] = useState(() => {
    const actividades = menuItems.find((item) => item.name === "Actividades");
    return isSubItemActive(actividades?.subItems);
  });

  const [isEquipoOpen, setIsEquipoOpen] = useState(() => {
    const equipo = menuItems.find((item) => item.name === "Equipo");
    return isSubItemActive(equipo?.subItems);
  });

  // Efecto para abrir el submenú si la URL coincide y cerrar el sidebar móvil tras cambiar de página
  useEffect(() => {
    const actividades = menuItems.find((item) => item.name === "Actividades");
    const equipo = menuItems.find((item) => item.name === "Equipo");

    setIsActividadesOpen(isSubItemActive(actividades?.subItems));
    setIsEquipoOpen(isSubItemActive(equipo?.subItems));

    // Cierra el sidebar en móvil cuando se navega a otra pantalla
    setIsMobileOpen(false);
  }, [pathname, menuItems]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.replace("/login");
    } catch (error) {
      console.error("Error al cerrar sesión:", error);
    }
  };

  return (
    <>
      <div className={styles["sidebar__mobile-toggle"]}>
        <button
          type="button"
          onClick={() => setIsMobileOpen((prev) => !prev)}
          className={styles["sidebar__menu-button"]}
          aria-label="Abrir menú"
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

      <aside className={`${styles.sidebar} ${isMobileOpen ? styles["sidebar--open"] : styles["sidebar--closed"]}`}>
        <div>
          <div className={styles["sidebar__header"]}>
            <picture>
              <source media="(prefers-color-scheme: dark)" srcSet="/logo_ufro_lt.png" />
              <Image
                src="/logo_ufro.png"
                alt="UFRO Vinculación Temprana"
                width={1303}
                height={442}
                className={styles["sidebar__logo"]}
              />
            </picture>
            <button
              type="button"
              onClick={() => setIsMobileOpen(false)}
              className={styles["sidebar__close-button"]}
            >
              <X className={styles["sidebar__icon"]} />
            </button>
          </div>

          <nav className={styles["sidebar__nav"]} aria-busy={!isAuthenticated}>
            {!isAuthenticated && (
              /* Sesión resolviendo: nunca pintar el menú de un rol equivocado */
              <>
                <Skeleton height="2.5rem" radius="0.75rem" />
                <Skeleton height="2.5rem" radius="0.75rem" />
                <Skeleton height="2.5rem" radius="0.75rem" />
                <Skeleton height="2.5rem" radius="0.75rem" />
              </>
            )}
            {isAuthenticated && menuItems.map((item) => {
              const Icon = item.icon;
              const hasSubItems = Boolean(item.subItems && item.subItems.length > 0);
              const isParentActive = isSubItemActive(item.subItems);
              const isActive = item.href ? pathname === item.href : false;

              if (hasSubItems) {
                const isOpen = item.name === "Actividades" ? isActividadesOpen : item.name === "Equipo" ? isEquipoOpen : false;
                const handleToggle =
                  item.name === "Actividades"
                    ? () => setIsActividadesOpen((prev) => !prev)
                    : item.name === "Equipo"
                      ? () => setIsEquipoOpen((prev) => !prev)
                      : () => undefined;

                return (
                  <div key={item.name}>
                    <button
                      type="button"
                      onClick={handleToggle}
                      className={`${styles["sidebar__item-button"]} ${
                        isParentActive ? styles["sidebar__item-button--active"] : styles["sidebar__item-button--default"]
                      }`}
                    >
                      <div className={styles["sidebar__item-content"]}>
                        <Icon
                          className={`${styles["sidebar__item-icon"]} ${isParentActive ? styles["sidebar__item-icon--active"] : ""}`}
                        />
                        <span>{item.name}</span>
                      </div>
                      <ChevronDown
                        className={`${styles["sidebar__chevron"]} ${isOpen ? styles["sidebar__chevron--open"] : ""}`}
                      />
                    </button>

                    {isOpen && (
                      <div className={styles["sidebar__submenu"]}>
                        {item.subItems?.map((subItem) => {
                          const SubIcon = subItem.icon;
                          const isSubActive = pathname === subItem.href;

                          return (
                            <Link
                              key={subItem.name}
                              href={subItem.href}
                              className={`${styles["sidebar__submenu-link"]} ${
                                isSubActive ? styles["sidebar__submenu-link--active"] : styles["sidebar__submenu-link--default"]
                              }`}
                            >
                              <SubIcon
                                className={`${styles["sidebar__submenu-icon"]} ${isSubActive ? styles["sidebar__submenu-icon--active"] : ""}`}
                              />
                              <span>{subItem.name}</span>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <Link
                  key={item.name}
                  href={item.href!}
                  className={`${styles["sidebar__link"]} ${isActive ? styles["sidebar__link--active"] : styles["sidebar__link--default"]}`}
                >
                  <div className={styles["sidebar__item-content"]}>
                    <Icon className={`${styles["sidebar__item-icon"]} ${isActive ? styles["sidebar__item-icon--active"] : ""}`} />
                    <span>{item.name}</span>
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className={styles["sidebar__footer"]}>
          {session ? (
            <div className={styles["sidebar__profile"]}>
              <p className={styles["sidebar__profile-name"]}>{session.name || session.email}</p>
              <div className={styles["sidebar__profile-status"]}>
                <span className={styles["sidebar__profile-dot"]}></span>
                <span className={styles["sidebar__profile-role"]}>{session.role}</span>
              </div>
            </div>
          ) : (
            /* Perfil aún no resuelto */
            <div className={styles["sidebar__profile"]}>
              <Skeleton width="70%" height="0.75rem" />
              <Skeleton width="40%" height="0.75rem" className={styles["sidebar__profile-skeleton-gap"]} />
            </div>
          )}

          <Link
            href="/configuracion"
            className={`${styles["sidebar__link"]} ${
              isConfigActive ? styles["sidebar__link--active"] : styles["sidebar__link--default"]
            }`}
          >
            <div className={styles["sidebar__item-content"]}>
              <Settings
                className={`${styles["sidebar__item-icon"]} ${
                  isConfigActive ? styles["sidebar__item-icon--active"] : ""
                }`}
              />
              <span>Configuración</span>
            </div>
          </Link>

          <button type="button" onClick={handleLogout} className={styles["sidebar__logout"]}>
            <LogOut className={styles["sidebar__logout-icon"]} />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>
    </>
  );
}
